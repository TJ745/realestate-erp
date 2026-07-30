import { z } from "zod";

export const EMPLOYMENT_TYPES = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERN",
] as const;

export const EMPLOYEE_STATUSES = ["ACTIVE", "ON_LEAVE", "TERMINATED"] as const;
export type EmployeeStatusValue = (typeof EMPLOYEE_STATUSES)[number];

export const LEAVE_TYPES = [
  "ANNUAL",
  "SICK",
  "UNPAID",
  "MATERNITY",
  "PATERNITY",
  "OTHER",
] as const;

export const LEAVE_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
] as const;
export type LeaveStatusValue = (typeof LEAVE_STATUSES)[number];

export const ATTENDANCE_STATUSES = [
  "PRESENT",
  "REMOTE",
  "HALF_DAY",
  "ON_LEAVE",
  "ABSENT",
  "HOLIDAY",
] as const;
export type AttendanceStatusValue = (typeof ATTENDANCE_STATUSES)[number];

const optionalId = z
  .string()
  .optional()
  .transform((v) => (v ? v : null));

const dateString = (label: string) =>
  z
    .string()
    .min(1, `${label} is required`)
    .transform((v) => new Date(v))
    .refine((d) => !Number.isNaN(d.getTime()), {
      message: `Enter a valid ${label.toLowerCase()}`,
    });

const money = (label: string) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0), {
      message: `Enter a valid ${label}`,
    });

// ---------------------------------------------------------------
// Departments
// ---------------------------------------------------------------

export const departmentSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(120),
});
export const updateDepartmentSchema = departmentSchema.extend({
  id: z.string().min(1),
});
export const deleteDepartmentSchema = z.object({ id: z.string().min(1) });

// ---------------------------------------------------------------
// Employees
// ---------------------------------------------------------------

const employeeFields = {
  firstName: z.string().min(1, "First name is required").max(80),
  lastName: z.string().min(1, "Last name is required").max(80),
  email: z
    .email("Enter a valid email")
    .or(z.literal(""))
    .transform((v) => v || null),
  phone: z.string().max(32).transform((v) => v || null),
  jobTitle: z.string().max(120).transform((v) => v || null),
  departmentId: optionalId,
  branchId: optionalId,
  userId: optionalId,
  employmentType: z.enum(EMPLOYMENT_TYPES),
  status: z.enum(EMPLOYEE_STATUSES),
  joinDate: dateString("Join date"),
  endDate: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : null)),
  basicSalary: money("basic salary"),
  housingAllowance: money("housing allowance"),
  transportationAllowance: money("transportation allowance"),
  mobileAllowance: money("mobile allowance"),
  foodAllowance: money("food allowance"),
  otherAllowances: money("other allowances"),
  nationality: z.string().max(80).transform((v) => v || null),
  emergencyContact: z.string().max(160).transform((v) => v || null),
  notes: z.string().max(1000).transform((v) => v || null),
};

export const createEmployeeSchema = z.object(employeeFields);
export type CreateEmployeeInput = z.input<typeof createEmployeeSchema>;

export const updateEmployeeSchema = z.object({
  id: z.string().min(1),
  ...employeeFields,
});
export type UpdateEmployeeInput = z.input<typeof updateEmployeeSchema>;
export type UpdateEmployeeOutput = z.output<typeof updateEmployeeSchema>;

export const deleteEmployeeSchema = z.object({ id: z.string().min(1) });

// ---------------------------------------------------------------
// Leave
// ---------------------------------------------------------------

export const createLeaveSchema = z
  .object({
    employeeId: z.string().min(1, "Select an employee"),
    type: z.enum(LEAVE_TYPES),
    startDate: dateString("Start date"),
    endDate: dateString("End date"),
    reason: z.string().max(500).transform((v) => v || null),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be on or after the start date",
    path: ["endDate"],
  });
export type CreateLeaveInput = z.input<typeof createLeaveSchema>;
export type CreateLeaveOutput = z.output<typeof createLeaveSchema>;

export const leaveIdSchema = z.object({ id: z.string().min(1) });

// ---------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------

const timeString = z
  .string()
  .regex(/^([01]?\d|2[0-3]):[0-5]\d$/, "Use HH:MM")
  .or(z.literal(""))
  .optional()
  .transform((v) => v || null);

export const upsertAttendanceSchema = z.object({
  employeeId: z.string().min(1),
  date: dateString("Date"),
  status: z.enum(ATTENDANCE_STATUSES),
  checkIn: timeString,
  checkOut: timeString,
});
export type UpsertAttendanceInput = z.input<typeof upsertAttendanceSchema>;
