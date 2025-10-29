# Quiz Challenge App

A simple and fast quiz application with timer, leaderboard, and admin panel features.

## Features

✅ User Registration & Login
✅ 60-second countdown timer
✅ Real-time scoring system
✅ Leaderboard with top performers
✅ Admin panel for question management
✅ Mobile responsive design
✅ Black & yellow color scheme

## Installation

1. Install dependencies:

```bash
npm install
```

2. Setup environment (optional - for payment integration):

Create a `.env` file in project root:

```env
PORT=3000
JWT_SECRET=your-secret-key-change-in-production
STRIPE_SECRET_KEY=sk_test_your_key_here
STRIPE_PUBLISHABLE_KEY=pk_test_your_key_here
```

3. Start the server:

```bash
npm start
```

4. Open your browser and go to:

```
http://localhost:3000
```

### For Payment Integration

See detailed guides:

- `API_KEY_ALMA_REHBERİ.md` - How to get API keys
- `ÖDEME_ENTEGRASYON.md` - Payment integration docs

## Default Admin Account

- **Email:** admin@quiz.com
- **Password:** admin123

## Project Structure

```
quiz/
├── server.js          # Backend server
├── package.json       # Dependencies
├── quiz.db           # SQLite database (auto-generated)
├── public/
│   ├── index.html     # Login/Register page
│   ├── quiz.html      # Quiz game page
│   ├── leaderboard.html # Leaderboard page
│   ├── admin.html     # Admin panel
│   ├── app.js         # Main JavaScript (auth)
│   ├── quiz.js        # Quiz logic with timer
│   ├── leaderboard.js # Leaderboard display
│   ├── admin.js       # Admin panel logic
│   └── styles.css     # Styling (black & yellow)
└── README.md
```

## How to Use

### For Users:

1. Register a new account or login
2. Click "Start Quiz"
3. Answer as many questions as possible in 60 seconds
4. View your score and position on the leaderboard

### For Admins:

1. Login with admin credentials
2. Click "Admin Panel" button
3. Add, edit, or delete questions
4. View all users

## API Endpoints

### Authentication

- `POST /api/register` - Register new user
- `POST /api/login` - Login user
- `GET /api/me` - Get current user

### Quiz

- `GET /api/questions` - Get quiz questions (protected)
- `POST /api/submit-quiz` - Submit answers (protected)

### Leaderboard

- `GET /api/leaderboard` - Get top scores

### Admin

- `GET /api/admin/questions` - Get all questions
- `POST /api/admin/questions` - Add question
- `PUT /api/admin/questions/:id` - Update question
- `DELETE /api/admin/questions/:id` - Delete question
- `GET /api/admin/users` - Get all users

## Technologies Used

- **Backend:** Node.js, Express
- **Database:** SQLite3
- **Authentication:** JWT
- **Frontend:** HTML, CSS, JavaScript
- **Styling:** Black & yellow color scheme

## Future Enhancements

- Payment system integration (Stripe/Payoneer)
- More question categories
- User profile pages
- Social sharing features

## License

ISC
