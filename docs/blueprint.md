# **App Name**: Wise Wallet

## Core Features:

- User Authentication: Secure user authentication using Firebase Authentication with email/password and Google Sign-In.  All user data is associated with their unique UID.
- Dashboard Overview: Provides a comprehensive dashboard summarizing the user's financial status, including Net Worth, Liquid Assets, Bank Accounts, Cash, and Credit/Debt. Real-time calculation based on user's account data from Firestore.
- Account Management: Enables users to view, add, and manage their financial accounts, each displayed with its balance and type.  Accounts are stored in Firestore.
- Data Storage: Utilizes Firestore to store user accounts and transactions, ensuring data persistence and real-time updates.
- Transaction List: Displays the list of transactions related to user's account sorted by date and in descending order
- Account Balance Distribution Chart: Provides a visual representation of account balance distribution through a pie chart, offering insights into asset allocation. Only accounts with balance > 0 are showed in the chart.
- Account Transfer: Allows the user to select 2 different accounts (sender and receiver) and use a generative AI tool to detect suspicious transactions

## Style Guidelines:

- Primary color: Light Green (#66BB6A) to represent finances and growth. This will be the main color for account cards of 'Moneda' type.
- Background color: Very light green (#E8F5E9), a desaturated shade of the primary color to create a calm and unobtrusive backdrop.
- Accent color: Light Blue (#00BCD4), used for interactive elements and highlights to draw attention. This is used in the BBVA account type.
- Body and headline font: 'Inter', sans-serif, for a clean and modern interface.
- Utilize Material Icons to represent account types and actions, enhancing usability.
- Mobile-first responsive design with clear sections for dashboard metrics, account listings, and transaction displays.
- Subtle transitions and animations to enhance user experience when navigating between sections and updating data.