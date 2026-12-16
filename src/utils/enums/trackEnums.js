export const track_enum = {
  frontend: "frontend",
  backend: "backend",
  flutter: "flutter",
  "UI/UX": "UI/UX",
  datascience: "datascience",
  cybersecurity: "cybersecurity",
};

export const TRACKS = Object.values(track_enum);

export const enrollmentType_enum = {
  first_week: "first_week",
  second_week: "second_week",
  both_weeks: "both_weeks",
};

export const ENROLLMENT_TYPES = Object.values(enrollmentType_enum);

export const enrollmentStatus_enum = {
  active: "active",
  cancelled: "cancelled",
};

export const ticketStatus_enum = {
  active: "active",
  revoked: "revoked",
  expired: "expired",
};
