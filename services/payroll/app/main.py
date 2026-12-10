from decimal import Decimal, ROUND_HALF_UP
from typing import List
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, model_validator

app = FastAPI(title="PeopleCore Payroll Engine", version="1.0.0")
CENT = Decimal("0.01")

def money(value: Decimal) -> Decimal:
    return value.quantize(CENT, rounding=ROUND_HALF_UP)

class PayrollInput(BaseModel):
    employee_id: str = Field(min_length=1)
    base_salary: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    allowances: List[Decimal] = []
    deductions: List[Decimal] = []
    overtime_hours: Decimal = Field(default=Decimal("0"), ge=0, le=200)
    overtime_rate: Decimal = Field(default=Decimal("0"), ge=0)
    unpaid_leave_days: Decimal = Field(default=Decimal("0"), ge=0, le=31)
    working_days: Decimal = Field(default=Decimal("30"), gt=0, le=31)

    @model_validator(mode="after")
    def check_days(self):
        if self.unpaid_leave_days > self.working_days:
            raise ValueError("unpaid leave cannot exceed working days")
        if any(x < 0 for x in self.allowances + self.deductions):
            raise ValueError("components cannot be negative")
        return self

class PayrollResult(BaseModel):
    employee_id: str
    base_salary: Decimal
    allowance_total: Decimal
    overtime_pay: Decimal
    unpaid_leave_deduction: Decimal
    other_deductions: Decimal
    gross_pay: Decimal
    total_deductions: Decimal
    net_pay: Decimal
    currency: str = "INR"
    rounding: str = "ROUND_HALF_UP to 2 decimal places"

@app.get("/health")
def health():
    return {"status":"ok","service":"peoplecore-payroll"}

@app.post("/v1/calculate", response_model=PayrollResult)
def calculate(data: PayrollInput):
    allowance = money(sum(data.allowances, Decimal("0")))
    other_deductions = money(sum(data.deductions, Decimal("0")))
    overtime = money(data.overtime_hours * data.overtime_rate)
    daily_rate = data.base_salary / data.working_days
    unpaid = money(daily_rate * data.unpaid_leave_days)
    gross = money(data.base_salary + allowance + overtime)
    total_deductions = money(other_deductions + unpaid)
    net = money(gross - total_deductions)
    if net < 0:
        raise HTTPException(status_code=422, detail="Deductions cannot exceed gross pay.")
    return PayrollResult(
        employee_id=data.employee_id, base_salary=money(data.base_salary),
        allowance_total=allowance, overtime_pay=overtime,
        unpaid_leave_deduction=unpaid, other_deductions=other_deductions,
        gross_pay=gross, total_deductions=total_deductions, net_pay=net
    )
