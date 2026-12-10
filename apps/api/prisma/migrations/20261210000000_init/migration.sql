CREATE TYPE "Role" AS ENUM ('EMPLOYEE','MANAGER','HR','PAYROLL','ADMIN');
CREATE TYPE "LeaveStatus" AS ENUM ('PENDING','APPROVED','REJECTED','CANCELLED');
CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT','LATE','ABSENT','HALF_DAY');
CREATE TYPE "PayrollStatus" AS ENUM ('DRAFT','PROCESSING','COMPLETED','FAILED');
CREATE TABLE "User" ("id" TEXT NOT NULL,"email" TEXT NOT NULL,"passwordHash" TEXT NOT NULL,"role" "Role" NOT NULL DEFAULT 'EMPLOYEE',"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "User_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Department" ("id" TEXT NOT NULL,"name" TEXT NOT NULL,"code" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "Department_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Employee" ("id" TEXT NOT NULL,"employeeCode" TEXT NOT NULL,"firstName" TEXT NOT NULL,"lastName" TEXT NOT NULL,"email" TEXT NOT NULL,"phone" TEXT,"jobTitle" TEXT NOT NULL,"location" TEXT NOT NULL DEFAULT 'India',"joinDate" TIMESTAMP(3) NOT NULL,"employmentStatus" TEXT NOT NULL DEFAULT 'ACTIVE',"managerId" TEXT,"departmentId" TEXT NOT NULL,"userId" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "Employee_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Shift" ("id" TEXT NOT NULL,"name" TEXT NOT NULL,"startTime" TEXT NOT NULL,"endTime" TEXT NOT NULL,"timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',CONSTRAINT "Shift_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Attendance" ("id" TEXT NOT NULL,"employeeId" TEXT NOT NULL,"shiftId" TEXT,"workDate" TIMESTAMP(3) NOT NULL,"checkIn" TIMESTAMP(3),"checkOut" TIMESTAMP(3),"status" "AttendanceStatus" NOT NULL DEFAULT 'PRESENT',"source" TEXT NOT NULL DEFAULT 'WEB',"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "Attendance_pkey" PRIMARY KEY ("id"));
CREATE TABLE "LeaveRequest" ("id" TEXT NOT NULL,"employeeId" TEXT NOT NULL,"leaveType" TEXT NOT NULL,"startDate" TIMESTAMP(3) NOT NULL,"endDate" TIMESTAMP(3) NOT NULL,"days" DECIMAL(6,2) NOT NULL,"reason" TEXT NOT NULL,"status" "LeaveStatus" NOT NULL DEFAULT 'PENDING',"decidedBy" TEXT,"decidedAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "LeaveRequest_pkey" PRIMARY KEY ("id"));
CREATE TABLE "SalaryComponent" ("id" TEXT NOT NULL,"employeeId" TEXT NOT NULL,"name" TEXT NOT NULL,"componentType" TEXT NOT NULL,"amount" DECIMAL(12,2) NOT NULL,"taxable" BOOLEAN NOT NULL DEFAULT true,"effectiveFrom" TIMESTAMP(3) NOT NULL,CONSTRAINT "SalaryComponent_pkey" PRIMARY KEY ("id"));
CREATE TABLE "PayrollPeriod" ("id" TEXT NOT NULL,"name" TEXT NOT NULL,"startDate" TIMESTAMP(3) NOT NULL,"endDate" TIMESTAMP(3) NOT NULL,"status" TEXT NOT NULL DEFAULT 'OPEN',CONSTRAINT "PayrollPeriod_pkey" PRIMARY KEY ("id"));
CREATE TABLE "PayrollRun" ("id" TEXT NOT NULL,"periodId" TEXT NOT NULL,"idempotencyKey" TEXT NOT NULL,"status" "PayrollStatus" NOT NULL DEFAULT 'DRAFT',"grossTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,"deductionTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,"netTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "PayrollRun_pkey" PRIMARY KEY ("id"));
CREATE TABLE "PayrollItem" ("id" TEXT NOT NULL,"runId" TEXT NOT NULL,"employeeId" TEXT NOT NULL,"gross" DECIMAL(12,2) NOT NULL,"deductions" DECIMAL(12,2) NOT NULL,"net" DECIMAL(12,2) NOT NULL,CONSTRAINT "PayrollItem_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Payslip" ("id" TEXT NOT NULL,"employeeId" TEXT NOT NULL,"periodLabel" TEXT NOT NULL,"gross" DECIMAL(12,2) NOT NULL,"deductions" DECIMAL(12,2) NOT NULL,"net" DECIMAL(12,2) NOT NULL,"issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "Payslip_pkey" PRIMARY KEY ("id"));
CREATE TABLE "PerformanceReview" ("id" TEXT NOT NULL,"employeeId" TEXT NOT NULL,"reviewerName" TEXT NOT NULL,"cycle" TEXT NOT NULL,"rating" DECIMAL(3,2),"summary" TEXT,"status" TEXT NOT NULL DEFAULT 'DRAFT',"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "PerformanceReview_pkey" PRIMARY KEY ("id"));
CREATE TABLE "EmployeeDocument" ("id" TEXT NOT NULL,"employeeId" TEXT NOT NULL,"title" TEXT NOT NULL,"storageKey" TEXT NOT NULL,"accessScope" TEXT NOT NULL DEFAULT 'HR',"retentionUntil" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "EmployeeDocument_pkey" PRIMARY KEY ("id"));
CREATE TABLE "AuditEvent" ("id" TEXT NOT NULL,"actorId" TEXT,"action" TEXT NOT NULL,"entityType" TEXT NOT NULL,"entityId" TEXT,"requestId" TEXT,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Department_name_key" ON "Department"("name");
CREATE UNIQUE INDEX "Department_code_key" ON "Department"("code");
CREATE UNIQUE INDEX "Employee_employeeCode_key" ON "Employee"("employeeCode");
CREATE UNIQUE INDEX "Employee_email_key" ON "Employee"("email");
CREATE UNIQUE INDEX "Employee_userId_key" ON "Employee"("userId");
CREATE UNIQUE INDEX "Attendance_employeeId_workDate_key" ON "Attendance"("employeeId","workDate");
CREATE UNIQUE INDEX "PayrollPeriod_startDate_endDate_key" ON "PayrollPeriod"("startDate","endDate");
CREATE UNIQUE INDEX "PayrollRun_idempotencyKey_key" ON "PayrollRun"("idempotencyKey");
CREATE UNIQUE INDEX "PayrollItem_runId_employeeId_key" ON "PayrollItem"("runId","employeeId");
CREATE INDEX "Employee_departmentId_employmentStatus_idx" ON "Employee"("departmentId","employmentStatus");
CREATE INDEX "Attendance_workDate_status_idx" ON "Attendance"("workDate","status");
CREATE INDEX "LeaveRequest_employeeId_status_idx" ON "LeaveRequest"("employeeId","status");
CREATE INDEX "PayrollRun_periodId_status_idx" ON "PayrollRun"("periodId","status");
CREATE INDEX "AuditEvent_entityType_entityId_createdAt_idx" ON "AuditEvent"("entityType","entityId","createdAt");
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "Shift"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SalaryComponent" ADD CONSTRAINT "SalaryComponent_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PayrollRun" ADD CONSTRAINT "PayrollRun_periodId_fkey" FOREIGN KEY ("periodId") REFERENCES "PayrollPeriod"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PayrollItem" ADD CONSTRAINT "PayrollItem_runId_fkey" FOREIGN KEY ("runId") REFERENCES "PayrollRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Payslip" ADD CONSTRAINT "Payslip_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PerformanceReview" ADD CONSTRAINT "PerformanceReview_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "EmployeeDocument"
ADD CONSTRAINT "EmployeeDocument_employeeId_fkey"
FOREIGN KEY ("employeeId") REFERENCES "Employee"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;