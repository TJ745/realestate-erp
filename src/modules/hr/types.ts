import type {
  AttendanceStatusValue,
  EmployeeStatusValue,
  LeaveStatusValue,
} from "@/modules/hr/schemas";

/** Serializable DTOs passed from HR pages into client components. */

export type DepartmentOption = {
  id: string;
  name: string;
  employeeCount: number;
};

export type EmployeeRow = {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  jobTitle: string | null;
  departmentId: string | null;
  departmentName: string | null;
  branchId: string | null;
  userId: string | null;
  employmentType: string;
  status: EmployeeStatusValue;
  joinDate: string;
  endDate: string | null;
  basicSalary: number | null;
  housingAllowance: number | null;
  transportationAllowance: number | null;
  mobileAllowance: number | null;
  foodAllowance: number | null;
  otherAllowances: number | null;
  nationality: string | null;
  emergencyContact: string | null;
  notes: string | null;
};

export type LeaveRow = {
  id: string;
  employeeName: string;
  type: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string | null;
  status: LeaveStatusValue;
  approvedByName: string | null;
};

export type AttendanceCell = {
  employeeId: string;
  employeeName: string;
  jobTitle: string | null;
  status: AttendanceStatusValue | null;
  checkIn: string | null;
  checkOut: string | null;
};

export type PayrollRow = {
  employeeId: string;
  employeeNumber: string;
  name: string;
  departmentName: string | null;
  basicSalary: number;
  allowances: number;
  unpaidLeaveDays: number;
  deduction: number;
  net: number;
};

export type EmployeeOption = { id: string; name: string };
export type LinkableUserOption = { id: string; name: string };
