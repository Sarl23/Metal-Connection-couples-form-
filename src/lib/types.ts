export type UserRole = "admin" | "customer";
export type FormStatus = "draft" | "published";
export type QuestionType = "likert" | "single_choice" | "ranked_choice";
export type SessionStatus = "pending" | "partial" | "completed";
export type SubmissionStatus = "in_progress" | "submitted";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
};

export type Form = {
  id: string;
  title: string;
  description: string;
  status: FormStatus;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

export type CoupleSession = {
  id: string;
  form_id: string;
  label: string;
  share_code: string;
  status: SessionStatus;
  partner_a_id: string | null;
  partner_b_id: string | null;
  created_at: string;
  completed_at: string | null;
};

export type Submission = {
  id: string;
  session_id: string;
  form_id: string;
  respondent_id: string;
  status: SubmissionStatus;
  total_score: number | null;
  max_score: number | null;
  submitted_at: string | null;
};
