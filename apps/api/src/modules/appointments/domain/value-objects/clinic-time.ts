// A wall-clock time of day in the clinic's time zone, as minutes since
// midnight (09:30 is 570). It has no date and no offset: the same 09:00 is a
// different UTC instant in summer and in winter.
export type ClinicTime = number;
