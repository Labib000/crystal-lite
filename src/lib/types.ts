export type Role = "manager" | "employee";

export type Me = {
  id: string;
  name: string;
  role: Role;
  department: string;
  email: string | null;
  must_change_password: boolean;
};

export type LoginResponse = {
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  role: Role;
  user: { id: string; name: string };
  must_change_password: boolean;
};
