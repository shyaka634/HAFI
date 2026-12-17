import { z } from "zod";
import { isRwandaDistrict, isRwandaProvince } from "@/lib/rwanda";
import { CATEGORY_VALUE_PATTERN } from "@/features/services/service-categories";

const requiredText = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const categoryValueSchema = z.string().trim().regex(CATEGORY_VALUE_PATTERN, "Choose a valid service category.");
const internationalPhone = z.string().trim().max(18).regex(
  /^\+[1-9]\d{6,14}$/,
  "Enter a valid international phone number.",
);
const optionalInternationalPhone = z.preprocess(
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  internationalPhone.optional(),
);
const optionalEmail = z.preprocess(
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().toLowerCase().email().max(320).optional(),
);


function isSafeRemoteImageUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export const discoveryMediaSourceSchema = z.string().trim().min(1).refine(
  isSafeRemoteImageUrl,
  "Use a valid http(s) image or video URL.",
);

export const serviceSearchSchema = z.object({
  name: z.string().trim().max(120).optional(),
  category: categoryValueSchema.optional(),
  district: z.string().trim().refine((value) => !value || isRwandaDistrict(value), "Choose a valid district.").optional(),
  lat: z.coerce.number().min(-2.95).max(-1).optional(),
  lng: z.coerce.number().min(28.8).max(30.9).optional(),
  nearby: z.enum(["true"]).optional(),
});

export const submissionSchema = z.object({
  type: z.enum(["CREATE", "LOCATION_CHANGE"]),
  // The form sends an empty string for this hidden field on a new-service
  // submission. Treat it as absent; it is required only for a location change.
  targetServiceId: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.string().trim().min(1).optional(),
  ),
  name: requiredText(120),
  category: categoryValueSchema,
  district: z.string().refine(isRwandaDistrict, "Choose a valid district."),
  sector: optionalText(100),
  address: optionalText(240),
  phone: optionalText(30),
  about: optionalText(1000),
  photoUrl: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.string().trim().refine(isSafeRemoteImageUrl, "Use a valid place photo URL.").optional(),
  ),
  latitude: z.number().min(-2.95).max(-1),
  longitude: z.number().min(28.8).max(30.9),
  notes: optionalText(1000),
}).refine((data) => data.type !== "LOCATION_CHANGE" || Boolean(data.targetServiceId), {
  path: ["targetServiceId"],
  message: "Choose the official service that moved.",
}).refine((data) => data.type === "LOCATION_CHANGE" || Boolean(data.photoUrl), {
  path: ["photoUrl"],
  message: "Add a place photo uploaded to Cloudinary.",
});

export const reviewSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: optionalText(1000),
});

export const superAdminSubmissionUpdateSchema = z.object({
  name: requiredText(120),
  category: categoryValueSchema,
  district: z.string().refine(isRwandaDistrict, "Choose a valid district."),
  sector: optionalText(100),
  address: optionalText(240),
  phone: optionalText(30),
  about: optionalText(1000),
  photoUrl: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.string().trim().refine(isSafeRemoteImageUrl, "Use a valid place photo URL.").optional(),
  ),
  latitude: z.number().min(-2.95).max(-1),
  longitude: z.number().min(28.8).max(30.9),
  notes: optionalText(1000),
  adminNote: optionalText(1000),
});

export const feedbackSchema = z.object({
  message: requiredText(1000),
  name: requiredText(100),
  phone: optionalInternationalPhone,
  email: optionalEmail,
  website: z.string().max(0).optional(),
});

const staffAssignmentFields = {
  role: z.enum(["USER", "AGENT", "PROVINCE_MANAGER"]),
  district: z.string().optional(),
  province: z.string().optional(),
  phone: optionalInternationalPhone,
};

function validateStaffAssignment(
  data: { role: "USER" | "AGENT" | "PROVINCE_MANAGER" | "SUPER_ADMIN"; district?: string; province?: string },
  context: z.RefinementCtx,
) {
  if (data.role === "AGENT" && !isRwandaDistrict(data.district ?? "")) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["district"], message: "An agent needs a valid district." });
  }
  if (data.role === "PROVINCE_MANAGER" && !isRwandaProvince(data.province ?? "")) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["province"], message: "A manager needs a valid province." });
  }
}

export const staffAssignmentSchema = z.object(staffAssignmentFields).superRefine(validateStaffAssignment);

const staffCreationFields = {
  ...staffAssignmentFields,
  role: z.enum(["USER", "AGENT", "PROVINCE_MANAGER", "SUPER_ADMIN"]),
};

export const staffCreationSchema = z.object({
  name: requiredText(100),
  email: z.string().trim().toLowerCase().email().max(320),
  password: z.string().min(8).max(128),
  ...staffCreationFields,
  phone: internationalPhone,
}).superRefine(validateStaffAssignment);
