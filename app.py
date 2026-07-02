from __future__ import annotations

import os
from datetime import date
from pathlib import Path

import pandas as pd
import streamlit as st

from utils.ar_logic import (
    AGING_BUCKETS,
    analyze_invoices,
    build_action_queue,
    excluded_view,
    summarize_invoices,
    top_risk_accounts,
)
from utils.email_generator import DEFAULT_MODEL, generate_email_draft


APP_DIR = Path(__file__).parent
SAMPLE_PATH = APP_DIR / "data" / "sample_invoices.csv"


st.set_page_config(
    page_title="AR Autopilot",
    layout="wide",
    initial_sidebar_state="expanded",
)


st.markdown(
    """
    <style>
    .block-container {
        padding-top: 1.6rem;
        padding-bottom: 2rem;
        max-width: 1320px;
    }
    h1, h2, h3 {
        letter-spacing: 0;
    }
    .app-eyebrow {
        color: #0f766e;
        font-size: 0.78rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        margin-bottom: 0.25rem;
    }
    .app-subtitle {
        color: #475569;
        font-size: 1rem;
        margin-top: -0.65rem;
        max-width: 780px;
    }
    [data-testid="stMetric"] {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 0.9rem 1rem;
    }
    [data-testid="stMetricLabel"] {
        color: #475569;
    }
    div[data-testid="stExpander"] {
        border-radius: 8px;
        border-color: #e2e8f0;
    }
    .summary-band {
        border-left: 4px solid #0f766e;
        background: #f0fdfa;
        padding: 0.8rem 1rem;
        margin: 0.7rem 0 1.1rem 0;
        color: #134e4a;
    }
    </style>
    """,
    unsafe_allow_html=True,
)


def currency(value: float) -> str:
    return f"${value:,.0f}"


def precise_currency(value: float) -> str:
    return f"${value:,.2f}"


def format_display(df: pd.DataFrame) -> pd.DataFrame:
    display = df.copy()
    for column in ["invoice_date", "due_date", "last_followup_date"]:
        if column in display.columns:
            dates = pd.to_datetime(display[column], errors="coerce")
            display[column] = dates.dt.strftime("%Y-%m-%d").fillna("")
    if "invoice_amount" in display.columns:
        display["invoice_amount"] = display["invoice_amount"].map(precise_currency)
    if "outstanding_amount" in display.columns:
        display["outstanding_amount"] = display["outstanding_amount"].map(precise_currency)
    if "risk_score" in display.columns:
        display["risk_score"] = display["risk_score"].round(1)
    return display


def style_priority(value: object) -> str:
    colors = {
        "Escalation": "background-color: #fee2e2; color: #991b1b; font-weight: 700;",
        "High": "background-color: #ffedd5; color: #9a3412; font-weight: 700;",
        "Medium": "background-color: #fef3c7; color: #92400e; font-weight: 700;",
        "Low": "background-color: #dcfce7; color: #166534; font-weight: 700;",
        "Excluded": "background-color: #e2e8f0; color: #475569; font-weight: 700;",
    }
    return colors.get(str(value), "")


def style_followup(value: object) -> str:
    if bool(value):
        return "background-color: #dbeafe; color: #1e40af; font-weight: 700;"
    return ""


@st.cache_data
def load_sample_data(path: str) -> pd.DataFrame:
    return pd.read_csv(path)


def attach_drafts(queue_df: pd.DataFrame, use_openai: bool, model: str) -> tuple[pd.DataFrame, list[str]]:
    queue_with_drafts = queue_df.copy()
    drafts: list[str] = []
    sources: list[str] = []
    warnings: list[str] = []

    for _, row in queue_with_drafts.iterrows():
        result = generate_email_draft(row.to_dict(), use_openai=use_openai, model=model)
        drafts.append(result.body)
        sources.append(result.source)
        if result.warning:
            warnings.append(result.warning)

    queue_with_drafts["email_draft"] = drafts
    queue_with_drafts["draft_source"] = sources
    return queue_with_drafts, warnings


st.markdown('<div class="app-eyebrow">AR Autopilot</div>', unsafe_allow_html=True)
st.title("AI-Powered Invoice Aging and Follow-Up System")
st.markdown(
    '<p class="app-subtitle">A local prototype for aging open receivables, prioritizing follow-up work, and preparing review-ready customer emails.</p>',
    unsafe_allow_html=True,
)

with st.sidebar:
    st.header("Controls")
    uploaded_file = st.file_uploader("Invoice CSV", type=["csv"])
    analysis_date = st.date_input("Analysis date", value=date.today())
    st.divider()

    api_key_available = bool(os.getenv("OPENAI_API_KEY"))
    model_default = os.getenv("OPENAI_MODEL") or DEFAULT_MODEL
    use_openai = st.checkbox(
        "Use OpenAI for draft polish",
        value=False,
        disabled=not api_key_available,
    )
    openai_model = st.text_input("OpenAI model", value=model_default, disabled=not use_openai)
    if not api_key_available:
        st.caption("Template drafts are active because OPENAI_API_KEY is not set.")

if uploaded_file is not None:
    raw_df = pd.read_csv(uploaded_file)
    source_label = uploaded_file.name
else:
    raw_df = load_sample_data(str(SAMPLE_PATH))
    source_label = "Bundled sample data"

try:
    invoices = analyze_invoices(raw_df, analysis_date)
except ValueError as exc:
    st.error(str(exc))
    st.stop()

summary = summarize_invoices(invoices)
queue = build_action_queue(invoices)
with st.spinner("Preparing email drafts..."):
    queue_with_drafts, draft_warnings = attach_drafts(queue, use_openai, openai_model)

if draft_warnings:
    st.warning(
        "OpenAI draft polish was unavailable for one or more invoices. Template drafts were used instead."
    )

st.caption(f"Data source: {source_label}")
st.markdown(
    f"""
    <div class="summary-band">
    As of {analysis_date.isoformat()}, {summary["overdue_count"]} open invoice(s)
    are overdue, representing {currency(summary["overdue_amount"])} of
    {currency(summary["total_outstanding"])} outstanding. {summary["followup_today_count"]}
    invoice(s) need follow-up today.
    </div>
    """,
    unsafe_allow_html=True,
)

metric_1, metric_2, metric_3, metric_4 = st.columns(4)
metric_1.metric("Total outstanding", currency(summary["total_outstanding"]))
metric_2.metric("Overdue amount", currency(summary["overdue_amount"]))
metric_3.metric("Overdue invoices", summary["overdue_count"])
metric_4.metric("Follow-ups today", summary["followup_today_count"])

bucket_cols = st.columns(4)
for index, bucket in enumerate(AGING_BUCKETS):
    bucket_cols[index].metric(f"{bucket} AR", currency(summary["bucket_amounts"].loc[bucket]))

aging_tab, risk_tab, queue_tab, email_tab, excluded_tab = st.tabs(
    ["Aging", "Risk", "Action Queue", "Email Drafts", "Excluded"]
)

with aging_tab:
    bucket_df = (
        summary["bucket_amounts"]
        .rename_axis("aging_bucket")
        .reset_index(name="invoice_amount")
    )
    st.subheader("Aging Mix")
    st.bar_chart(bucket_df, x="aging_bucket", y="invoice_amount", color="#0f766e")

    aging_columns = [
        "customer_name",
        "invoice_number",
        "due_date",
        "invoice_amount",
        "days_overdue",
        "aging_bucket",
        "priority",
        "status",
    ]
    aging_display = format_display(invoices[invoices["is_open_ar"]][aging_columns])
    st.dataframe(
        aging_display.style.map(style_priority, subset=["priority"]),
        use_container_width=True,
        hide_index=True,
        height=360,
    )

with risk_tab:
    st.subheader("Top 5 Highest-Risk Accounts")
    risk_df = top_risk_accounts(invoices)
    st.dataframe(format_display(risk_df), use_container_width=True, hide_index=True)

    priority_df = (
        invoices[invoices["is_open_ar"]]
        .groupby("priority", as_index=False)
        .agg(open_invoices=("invoice_number", "count"), amount=("invoice_amount", "sum"))
        .sort_values("amount", ascending=False)
    )
    priority_display = priority_df.copy()
    priority_display["amount"] = priority_display["amount"].map(precise_currency)
    st.subheader("Priority Breakdown")
    st.dataframe(
        priority_display.style.map(style_priority, subset=["priority"]),
        use_container_width=True,
        hide_index=True,
    )

with queue_tab:
    st.subheader("Action Queue")
    col_a, col_b = st.columns([1, 2])
    only_followup = col_a.toggle("Only follow-up due today", value=True)
    selected_priorities = col_b.multiselect(
        "Priority",
        ["Escalation", "High", "Medium", "Low"],
        default=["Escalation", "High", "Medium", "Low"],
    )

    queue_filtered = queue_with_drafts[queue_with_drafts["priority"].isin(selected_priorities)].copy()
    if only_followup:
        queue_filtered = queue_filtered[queue_filtered["needs_followup_today"]]

    queue_columns = [
        "customer_name",
        "contact_name",
        "invoice_number",
        "due_date",
        "invoice_amount",
        "days_overdue",
        "aging_bucket",
        "priority",
        "needs_followup_today",
        "suggested_action",
        "draft_source",
    ]
    queue_display = format_display(queue_filtered[queue_columns])
    st.dataframe(
        queue_display.style.map(style_priority, subset=["priority"]).map(
            style_followup,
            subset=["needs_followup_today"],
        ),
        use_container_width=True,
        hide_index=True,
        height=420,
    )

    export_name = f"ar_action_queue_{analysis_date.isoformat()}.csv"
    st.download_button(
        "Download full action queue CSV",
        data=queue_with_drafts.to_csv(index=False).encode("utf-8"),
        file_name=export_name,
        mime="text/csv",
        use_container_width=True,
    )

with email_tab:
    st.subheader("Review Email Drafts")
    overdue_drafts = queue_with_drafts[queue_with_drafts["days_overdue"] > 0].copy()
    if overdue_drafts.empty:
        st.info("No overdue invoices need draft emails for this analysis date.")
    else:
        for _, row in overdue_drafts.iterrows():
            title = (
                f"{row['priority']} | {row['customer_name']} | "
                f"{row['invoice_number']} | {int(row['days_overdue'])} days overdue"
            )
            with st.expander(title, expanded=bool(row["needs_followup_today"])):
                detail_cols = st.columns(4)
                detail_cols[0].metric("Amount", precise_currency(row["invoice_amount"]))
                detail_cols[1].metric("Bucket", row["aging_bucket"])
                detail_cols[2].metric("Draft source", row["draft_source"])
                detail_cols[3].metric("Follow-up due", "Yes" if row["needs_followup_today"] else "No")
                st.text_area(
                    "Draft",
                    value=row["email_draft"],
                    height=260,
                    key=f"draft_{row['invoice_number']}",
                )

with excluded_tab:
    st.subheader("Excluded From AR Calculations")
    excluded = excluded_view(invoices)
    if excluded.empty:
        st.info("No paid, closed, or otherwise excluded invoices were found.")
    else:
        excluded_columns = [
            "customer_name",
            "invoice_number",
            "status",
            "invoice_amount",
            "due_date",
            "suggested_action",
        ]
        st.dataframe(
            format_display(excluded[excluded_columns]),
            use_container_width=True,
            hide_index=True,
        )
