from __future__ import annotations

import os
from dataclasses import dataclass
from datetime import date
from typing import Any, Mapping


DEFAULT_MODEL = "gpt-5.5"


@dataclass(frozen=True)
class EmailDraftResult:
    body: str
    source: str
    warning: str | None = None


def _value(invoice: Mapping[str, Any], key: str, default: Any = "") -> Any:
    value = invoice.get(key, default)
    if value is None:
        return default
    return value


def _date_text(value: Any) -> str:
    if hasattr(value, "date"):
        return value.date().isoformat()
    if isinstance(value, date):
        return value.isoformat()
    text = str(value).strip()
    return text[:10] if text and text.lower() != "nat" else ""


def _currency(value: Any) -> str:
    try:
        return f"${float(value):,.2f}"
    except (TypeError, ValueError):
        return "$0.00"


def _first_name(full_name: str) -> str:
    parts = str(full_name).strip().split()
    return parts[0] if parts else "there"


def generate_template_draft(invoice: Mapping[str, Any]) -> str:
    draft_type = str(_value(invoice, "draft_type", "No draft needed"))
    if draft_type == "No draft needed":
        return "No draft needed"

    contact_name = str(_value(invoice, "contact_name", "there"))
    first_name = _first_name(contact_name)
    customer_name = str(_value(invoice, "customer_name", "your organization"))
    invoice_number = str(_value(invoice, "invoice_number", "the invoice"))
    amount = _currency(_value(invoice, "invoice_amount", 0))
    due_date = _date_text(_value(invoice, "due_date", ""))
    days_overdue = int(float(_value(invoice, "days_overdue", 0) or 0))
    account_owner = str(_value(invoice, "account_owner", "Accounts Receivable"))

    if draft_type == "Friendly reminder":
        return (
            f"Subject: Friendly reminder: Invoice {invoice_number}\n\n"
            f"Hi {first_name},\n\n"
            f"I hope you are doing well. Our records show invoice {invoice_number} "
            f"for {amount}, due on {due_date}, is {days_overdue} days past due.\n\n"
            "Could you confirm payment timing or let us know if anything is needed "
            "from our team to process this invoice?\n\n"
            f"Thank you,\n{account_owner}"
        )

    if draft_type == "Firm reminder":
        return (
            f"Subject: Payment follow-up needed: Invoice {invoice_number}\n\n"
            f"Hi {first_name},\n\n"
            f"We are following up on invoice {invoice_number} for {amount}, originally "
            f"due on {due_date}. This balance is now {days_overdue} days overdue for "
            f"{customer_name}.\n\n"
            "Please prioritize payment or reply with the expected payment date. If "
            "there is a billing issue, send the details so we can resolve it quickly.\n\n"
            f"Regards,\n{account_owner}"
        )

    return (
        f"Subject: Escalation: Overdue invoice {invoice_number}\n\n"
        f"Hi {first_name},\n\n"
        f"Invoice {invoice_number} for {amount} remains open for {customer_name}. "
        f"It was due on {due_date} and is now {days_overdue} days overdue.\n\n"
        "We need to align on immediate payment status, a confirmed payment date, or "
        "a resolution path for any billing blocker. Please respond with an update "
        "so our AR team can close the loop.\n\n"
        f"Regards,\n{account_owner}"
    )


def _openai_prompt(invoice: Mapping[str, Any], template: str) -> str:
    return (
        "Rewrite the accounts receivable email below for a healthcare B2B customer. "
        "Keep it concise, professional, and ready for human review. Preserve all "
        "invoice numbers, dates, dollar amounts, and the requested tone. Do not add "
        "patient information, medical details, legal threats, or unverifiable claims.\n\n"
        f"Customer: {_value(invoice, 'customer_name')}\n"
        f"Contact: {_value(invoice, 'contact_name')}\n"
        f"Invoice: {_value(invoice, 'invoice_number')}\n"
        f"Amount: {_currency(_value(invoice, 'invoice_amount', 0))}\n"
        f"Days overdue: {_value(invoice, 'days_overdue', 0)}\n"
        f"Tone: {_value(invoice, 'draft_type')}\n\n"
        f"Template draft:\n{template}"
    )


def _extract_output_text(response: Any) -> str:
    output_text = getattr(response, "output_text", None)
    if output_text:
        return str(output_text).strip()

    fragments: list[str] = []
    for item in getattr(response, "output", []) or []:
        for content in getattr(item, "content", []) or []:
            text = getattr(content, "text", None)
            if text:
                fragments.append(str(text))
    return "\n".join(fragments).strip()


def generate_email_draft(
    invoice: Mapping[str, Any],
    *,
    use_openai: bool = False,
    model: str | None = None,
) -> EmailDraftResult:
    template = generate_template_draft(invoice)
    if template == "No draft needed":
        return EmailDraftResult(body=template, source="None")

    api_key = os.getenv("OPENAI_API_KEY")
    selected_model = model or os.getenv("OPENAI_MODEL") or DEFAULT_MODEL
    if not use_openai or not api_key:
        return EmailDraftResult(body=template, source="Template")

    try:
        from openai import OpenAI

        client = OpenAI(api_key=api_key)
        response = client.responses.create(
            model=selected_model,
            input=_openai_prompt(invoice, template),
        )
        text = _extract_output_text(response)
        if not text:
            raise RuntimeError("OpenAI returned an empty response.")
        return EmailDraftResult(body=text, source=f"OpenAI {selected_model}")
    except Exception as exc:  # noqa: BLE001 - optional integration must never block the app.
        return EmailDraftResult(
            body=template,
            source="Template",
            warning=f"OpenAI draft generation failed for invoice {_value(invoice, 'invoice_number')}: {exc}",
        )
