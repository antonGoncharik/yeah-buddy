export interface GrantView {
  id: string;
  expires_at: string;
  claimed: boolean;
  person: string | null;
}

export interface GrantAthleteView {
  id: string;
  expires_at: string;
  person: string;
}

export interface GrantHome {
  outgoing: GrantView[];
  athletes: GrantAthleteView[];
}

export interface IssuedGrantLink {
  url: string;
  text: string;
  grant: GrantView;
}
