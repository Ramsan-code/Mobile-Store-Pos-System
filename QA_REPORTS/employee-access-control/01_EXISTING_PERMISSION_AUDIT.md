# Existing permission audit

The old route and API policy inferred permissions from the profile role. Manager and Cashier legacy reads still returned a workspace snapshot, with role-specific redactions. The Owner could create and activate accounts but could not independently assign pages and actions. The previous browser gate revalidated role and account status without comparing assignments. Physical payroll records and authenticated profiles already used a stable optional employee ID.
