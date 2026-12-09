export const MAX_NOMINATION_CATEGORIES = 2;
export const MINOR_AGE_GROUPS = new Set(["8-12", "13-17"]);

export function validateNomination(input) {
  const errors = {};
  const required = ["awardId", "nomineeName", "ageGroup", "mobile", "email", "bio"];
  for (const field of required) {
    if (!String(input[field] ?? "").trim()) errors[field] = "This field is required.";
  }
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    errors.email = "Enter a valid email address.";
  }
  if (input.mobile && !/^[+()\d\s-]{7,20}$/.test(input.mobile)) {
    errors.mobile = "Enter a valid mobile number.";
  }
  if (input.socialUrl && !isHttpUrl(input.socialUrl)) {
    errors.socialUrl = "Enter a valid http or https profile URL.";
  }
  if (!["8-12", "13-17", "18-25", "26-40", "41+"].includes(input.ageGroup)) {
    errors.ageGroup = "Select a valid age group.";
  }
  if (MINOR_AGE_GROUPS.has(input.ageGroup)) {
    for (const field of ["name", "relationship", "mobile"]) {
      if (!String(input.guardian?.[field] ?? "").trim()) {
        errors[`guardian.${field}`] = "Guardian information is required for nominees under 18.";
      }
    }
  }
  if (input.nomineeName && input.nomineeName.trim().length > 100) {
    errors.nomineeName = "Name must be 100 characters or fewer.";
  }
  if (input.bio && input.bio.trim().length > 1200) {
    errors.bio = "Biography must be 1200 characters or fewer.";
  }
  return errors;
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
