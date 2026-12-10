from fastapi.testclient import TestClient
from app.main import app
client = TestClient(app)

def test_calculation_uses_decimal_rounding():
    response = client.post("/v1/calculate", json={
        "employee_id":"PC-001","base_salary":"50000.00",
        "allowances":["5000.00"],"deductions":["1200.00"],
        "overtime_hours":"2","overtime_rate":"500",
        "unpaid_leave_days":"1","working_days":"30"
    })
    assert response.status_code == 200
    body = response.json()
    assert body["gross_pay"] == "56000.00"
    assert body["unpaid_leave_deduction"] == "1666.67"
    assert body["net_pay"] == "53133.33"

def test_invalid_unpaid_leave_rejected():
    response = client.post("/v1/calculate", json={
        "employee_id":"PC-001","base_salary":"1000",
        "unpaid_leave_days":"4","working_days":"3"
    })
    assert response.status_code == 422
