from __future__ import annotations

from datetime import date
from typing import Iterable

import pandas as pd


REQUIRED_COLUMNS = [
    "customer_name",
    "contact_name",
    "customer_email",
    "invoice_number",
    "invoice_date",
    "due_date",
    "invoice_amount",
    "status",
    "last_followup_date",
    "account_owner",
]

OPEN_STATUSES = {"open", "unpaid", "pending"}
AGING_BUCKETS = ["Current", "1 to 30", "31 to 60", "61+"]
PRIORITY_ORDER = {"Escalation": 4, "High": 3, "Medium": 2, "Low": 1, "Excluded": 0}


def normalize_column_name(column: str) -> str:
    return str(column).strip().lower().replace(" ", "_").replace("-", "_")


def normalize_columns(df: pd.DataFrame) -> pd.DataFrame:
    normalized = df.copy()
    normalized.columns = [normalize_column_name(column) for column in normalized.columns]
    return normalized


def validate_required_columns(df: pd.DataFrame) -> None:
    missing = [column for column in REQUIRED_COLUMNS if column not in df.columns]
    if missing:
        raise ValueError(
            "The CSV is missing required column(s): "
            + ", ".join(missing)
            + ". Required columns are: "
            + ", ".join(REQUIRED_COLUMNS)
            + "."
        )


def _parse_required_dates(df: pd.DataFrame, columns: Iterable[str]) -> pd.DataFrame:
    parsed = df.copy()
    for column in columns:
        parsed[column] = pd.to_datetime(parsed[column], errors="coerce")
        invalid_rows = parsed.index[parsed[column].isna()].tolist()
        if invalid_rows:
            examples = ", ".join(str(row + 2) for row in invalid_rows[:5])
            raise ValueError(
                f"Column '{column}' contains invalid or blank dates. Check CSV row(s): {examples}."
            )
    return parsed


def _parse_optional_followup_date(df: pd.DataFrame) -> pd.DataFrame:
    parsed = df.copy()
    blank_mask = parsed["last_followup_date"].isna() | (
        parsed["last_followup_date"].astype(str).str.strip() == ""
    )
    parsed["last_followup_date"] = pd.to_datetime(parsed["last_followup_date"], errors="coerce")
    invalid_mask = parsed["last_followup_date"].isna() & ~blank_mask
    if invalid_mask.any():
        examples = ", ".join(str(row + 2) for row in parsed.index[invalid_mask][:5])
        raise ValueError(
            "Column 'last_followup_date' contains invalid dates. "
            f"Blank values are allowed. Check CSV row(s): {examples}."
        )
    return parsed


def _parse_amounts(df: pd.DataFrame) -> pd.DataFrame:
    parsed = df.copy()
    amount_text = (
        parsed["invoice_amount"]
        .astype(str)
        .str.replace("$", "", regex=False)
        .str.replace(",", "", regex=False)
        .str.strip()
    )
    parsed["invoice_amount"] = pd.to_numeric(amount_text, errors="coerce")
    invalid_rows = parsed.index[parsed["invoice_amount"].isna()].tolist()
    if invalid_rows:
        examples = ", ".join(str(row + 2) for row in invalid_rows[:5])
        raise ValueError(
            f"Column 'invoice_amount' contains invalid values. Check CSV row(s): {examples}."
        )
    return parsed


def _aging_bucket(days_overdue: int) -> str:
    if days_overdue <= 0:
        return "Current"
    if days_overdue <= 30:
        return "1 to 30"
    if days_overdue <= 60:
        return "31 to 60"
    return "61+"


def _priority(days_overdue: int, amount: float, is_open_ar: bool) -> str:
    if not is_open_ar:
        return "Excluded"
    if days_overdue >= 61 or amount > 10_000:
        return "Escalation"
    if days_overdue >= 31:
        return "High"
    if days_overdue >= 8:
        return "Medium"
    return "Low"


def _suggested_action(row: pd.Series) -> str:
    if not row["is_open_ar"]:
        return "Excluded from AR calculations"
    if row["days_overdue"] <= 0:
        if row["priority"] == "Escalation":
            return "Monitor high-dollar invoice before due date"
        return "No follow-up needed before due date"
    if row["priority"] == "Escalation":
        return "Escalate to account owner and send executive reminder"
    if row["days_overdue"] <= 7:
        return "Send friendly reminder"
    if row["days_overdue"] <= 30:
        return "Send firm reminder"
    return "Notify account owner and send firm reminder"


def _draft_type(row: pd.Series) -> str:
    if not row["is_open_ar"] or row["days_overdue"] <= 0:
        return "No draft needed"
    if row["priority"] == "Escalation":
        return "Escalation"
    if row["days_overdue"] <= 7:
        return "Friendly reminder"
    return "Firm reminder"


def analyze_invoices(raw_df: pd.DataFrame, analysis_date: date | pd.Timestamp | None = None) -> pd.DataFrame:
    if raw_df.empty:
        raise ValueError("The CSV does not contain any invoice rows.")

    df = normalize_columns(raw_df)
    validate_required_columns(df)
    df = df[REQUIRED_COLUMNS].copy()
    df = _parse_required_dates(df, ["invoice_date", "due_date"])
    df = _parse_optional_followup_date(df)
    df = _parse_amounts(df)

    as_of = pd.Timestamp(analysis_date or date.today()).normalize()
    df["status_normalized"] = df["status"].astype(str).str.strip().str.lower()
    df["is_open_ar"] = df["status_normalized"].isin(OPEN_STATUSES)
    df["analysis_date"] = as_of.date().isoformat()

    df["days_until_due"] = (df["due_date"] - as_of).dt.days
    raw_days_overdue = (as_of - df["due_date"]).dt.days
    df["days_overdue"] = raw_days_overdue.clip(lower=0)
    df.loc[~df["is_open_ar"], "days_overdue"] = 0

    df["aging_bucket"] = df["days_overdue"].apply(_aging_bucket)
    df.loc[~df["is_open_ar"], "aging_bucket"] = "Excluded"

    df["priority"] = df.apply(
        lambda row: _priority(
            int(row["days_overdue"]),
            float(row["invoice_amount"]),
            bool(row["is_open_ar"]),
        ),
        axis=1,
    )
    df["suggested_action"] = df.apply(_suggested_action, axis=1)
    df["draft_type"] = df.apply(_draft_type, axis=1)

    followup_cutoff = as_of - pd.Timedelta(days=7)
    df["needs_followup_today"] = (
        df["is_open_ar"]
        & (df["days_overdue"] > 0)
        & (df["last_followup_date"].isna() | (df["last_followup_date"] <= followup_cutoff))
    )
    df["priority_rank"] = df["priority"].map(PRIORITY_ORDER).fillna(0).astype(int)
    df["risk_score"] = (
        df["priority_rank"] * 100
        + df["days_overdue"].clip(lower=0)
        + (df["invoice_amount"] / 1000).round(1)
        + df["needs_followup_today"].astype(int) * 10
    )

    return df.sort_values(
        by=["is_open_ar", "priority_rank", "days_overdue", "invoice_amount"],
        ascending=[False, False, False, False],
    ).reset_index(drop=True)


def open_ar_view(df: pd.DataFrame) -> pd.DataFrame:
    return df[df["is_open_ar"]].copy()


def excluded_view(df: pd.DataFrame) -> pd.DataFrame:
    return df[~df["is_open_ar"]].copy()


def summarize_invoices(df: pd.DataFrame) -> dict:
    open_df = open_ar_view(df)
    overdue_df = open_df[open_df["days_overdue"] > 0]

    bucket_amounts = (
        open_df.groupby("aging_bucket", observed=False)["invoice_amount"]
        .sum()
        .reindex(AGING_BUCKETS, fill_value=0)
    )

    return {
        "open_invoice_count": int(len(open_df)),
        "excluded_invoice_count": int((~df["is_open_ar"]).sum()),
        "total_outstanding": float(open_df["invoice_amount"].sum()),
        "overdue_amount": float(overdue_df["invoice_amount"].sum()),
        "overdue_count": int(len(overdue_df)),
        "followup_today_count": int(open_df["needs_followup_today"].sum()),
        "bucket_amounts": bucket_amounts,
        "priority_counts": open_df["priority"].value_counts().to_dict(),
    }


def build_action_queue(df: pd.DataFrame) -> pd.DataFrame:
    open_df = open_ar_view(df).copy()
    columns = [
        "customer_name",
        "contact_name",
        "customer_email",
        "invoice_number",
        "invoice_date",
        "due_date",
        "invoice_amount",
        "status",
        "last_followup_date",
        "account_owner",
        "days_until_due",
        "days_overdue",
        "aging_bucket",
        "priority",
        "suggested_action",
        "needs_followup_today",
        "draft_type",
        "risk_score",
    ]
    sorted_df = open_df.sort_values(
        by=["needs_followup_today", "priority_rank", "days_overdue", "invoice_amount"],
        ascending=[False, False, False, False],
    )
    return sorted_df[columns]


def top_risk_accounts(df: pd.DataFrame, limit: int = 5) -> pd.DataFrame:
    open_df = open_ar_view(df)
    if open_df.empty:
        return pd.DataFrame(
            columns=[
                "customer_name",
                "open_invoices",
                "outstanding_amount",
                "oldest_days_overdue",
                "highest_priority",
                "followups_due",
                "risk_score",
            ]
        )

    grouped = (
        open_df.groupby("customer_name", as_index=False)
        .agg(
            open_invoices=("invoice_number", "count"),
            outstanding_amount=("invoice_amount", "sum"),
            oldest_days_overdue=("days_overdue", "max"),
            highest_priority_rank=("priority_rank", "max"),
            followups_due=("needs_followup_today", "sum"),
            risk_score=("risk_score", "sum"),
        )
        .sort_values(
            by=["highest_priority_rank", "oldest_days_overdue", "outstanding_amount"],
            ascending=[False, False, False],
        )
        .head(limit)
    )
    rank_to_priority = {rank: priority for priority, rank in PRIORITY_ORDER.items()}
    grouped["highest_priority"] = grouped["highest_priority_rank"].map(rank_to_priority)
    grouped["followups_due"] = grouped["followups_due"].astype(int)
    return grouped[
        [
            "customer_name",
            "open_invoices",
            "outstanding_amount",
            "oldest_days_overdue",
            "highest_priority",
            "followups_due",
            "risk_score",
        ]
    ]
