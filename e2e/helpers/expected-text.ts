// Keep expected UI text independent of the application's translations.
export const loginText = {
  email: 'Email',
  password: 'Password',
  signIn: 'Sign In',
  signOut: 'Sign Out',
  tryDemo: 'Try Demo',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  missingEmail: 'Enter your email address.',
  invalidEmail: 'Enter a valid email address.',
  missingPassword: 'Enter your password.',
  invalidCredentials: 'Could not sign in. Check your email and password.',
  notOwner: 'This account does not have access to this workspace.',
  unavailable: 'Could not verify access right now. Please try again.',
  sessionExpired: 'Your session is no longer valid. Please sign in again.',
  signOutFailed: 'Could not confirm sign-out. Please try again before leaving this browser.',
  demoPending: 'The demo is being prepared. Please return soon.',
} as const;

export const demoText = {
  confirmationTitle: 'Explore the demo',
  continueButton: 'Continue to Demo',
  workspaceBanner: 'Demo mode · Sample data',
} as const;

export const overviewText = {
  heading: 'Monthly Overview',
  year: 'Year',
  openingBalanceDate: 'Calculated opening balance as of:',
  openingBankBalance: 'Opening Bank Balance',
  totalIncome: 'Total Income',
  totalExpenses: 'Total Expenses',
} as const;

export const bankTransactionsText = {
  navigation: 'Workspace navigation',
  page: 'Bank Transactions',
  projectedClosingBalance: 'Projected End-of-Month Balance',
  income: 'Income',
  expense: 'Expense',
  cardCharge: 'Card charge',
} as const;

// The demo shows its sample labels without the word "Sample".
export const demoTransactionText = {
  salary: 'Salary',
  rent: 'Rent',
  travelReimbursement: 'Travel reimbursement',
  bankTransfer: 'Bank transfer',
  isracard: 'Isracard •• 3371',
  mastercard: 'Mastercard •• 9016',
  visa: 'Visa •• 4582',
} as const;
