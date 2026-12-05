export type AuthStackParamList = {
  Welcome: undefined;
  AuthSheet: undefined;
  Login: { mode?: 'signup' | 'login' } | undefined;
  Verify: { email: string; mode: 'signup' | 'login'; resendIn: number };
};

export type ProgrammesStackParamList = {
  ProgrammeList: undefined;
  ProgrammeDetail: { id: string };
};

export type AppTabParamList = {
  Programmes: undefined;
  VerifyCertificate: undefined;
  Profile: undefined;
  Home: undefined;
};
