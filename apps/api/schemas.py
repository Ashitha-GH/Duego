from typing import Optional
from datetime import date, datetime

from pydantic import BaseModel, EmailStr, ConfigDict


class UserCreate(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    email: EmailStr


class UserLogin(BaseModel):
    email: EmailStr
    password: str

    model_config = ConfigDict(from_attributes=True)


class DocumentCreate(BaseModel):
    name: str
    document_type: str
    description: str | None = None
    issue_date: date | None = None
    expiry_date: date | None = None


class DocumentUpdate(BaseModel):
    name: str | None = None
    document_type: str | None = None
    description: str | None = None
    issue_date: date | None = None
    expiry_date: date | None = None

class PaymentCreate(BaseModel):
    document_id: int
    amount: int
    due_date: date
    description: str | None = None


class PaymentUpdate(BaseModel):
    amount: int | None = None
    due_date: date | None = None
    description: str | None = None


class ReminderCreate(BaseModel):
    document_id: int | None = None
    payment_id: int | None = None
    reminder_date: date
    message: str


class ReminderUpdate(BaseModel):
    reminder_date: date | None = None
    message: str | None = None
    status: str | None = None

    model_config = ConfigDict(from_attributes=True)


class DocumentAnalysisResponse(BaseModel):
    id: int
    document_id: int
    summary: str | None = None
    risk_level: str | None = None
    risk_reason: str | None = None
    extracted_text: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)



class PaymentRecipientCreate(BaseModel):
    recipient_type: str
    name: str
    upi_id: str | None = None


class PaymentRecipientResponse(BaseModel):
    id: int
    recipient_type: str
    name: str
    upi_id: str | None = None
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class PaymentOrderCreate(BaseModel):
    payment_id: int
    recipient_id: int


class DirectUPIPaymentCreate(BaseModel):
    payment_id: int
    recipient_id: int
    selected_upi_app: str


class DirectUPIPaymentResponse(BaseModel):
    transaction_id: int
    payment_id: int
    transaction_reference: str
    recipient_name: str
    recipient_upi_id: str
    amount: int
    currency: str
    status: str
    upi_uri: str


class PaymentTransactionResponse(BaseModel):
    id: int
    payment_id: int
    transaction_reference: str
    gateway_order_id: str | None = None
    amount: int
    currency: str
    status: str

    model_config = ConfigDict(from_attributes=True)


class RazorpayPaymentVerify(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class RazorpayOrderResponse(BaseModel):
    id: int
    payment_id: int
    transaction_reference: str
    gateway_order_id: str
    amount: int
    amount_in_paise: int
    currency: str
    status: str
    razorpay_key_id: str


class PaymentVerificationCreate(BaseModel):
    transaction_id: int
    status: str
    remarks: Optional[str] = None
    provider_reference: Optional[str] = None
