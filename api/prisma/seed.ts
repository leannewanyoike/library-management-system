import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error(
    'DATABASE_URL is not set. Copy .env.example to .env and fill it in.',
  );
}
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

// Same hashing as AuthService, so seeded accounts can log in.
const hashPassword = (password: string) => bcrypt.hash(password, 10);

type SeedBook = {
  title: string;
  author: string;
  isbn: string;
  publishedYear: number;
  totalCopies: number;
};

// 4 genres x 4 books = 16 books
const catalog: Record<string, SeedBook[]> = {
  Fiction: [
    {
      title: 'Things Fall Apart',
      author: 'Chinua Achebe',
      isbn: '9780385474542',
      publishedYear: 1958,
      totalCopies: 3,
    },
    {
      title: 'Petals of Blood',
      author: "Ngũgĩ wa Thiong'o",
      isbn: '9780143039174',
      publishedYear: 1977,
      totalCopies: 2,
    },
    {
      title: 'Half of a Yellow Sun',
      author: 'Chimamanda Ngozi Adichie',
      isbn: '9781400095209',
      publishedYear: 2006,
      totalCopies: 5,
    },
    {
      title: 'To Kill a Mockingbird',
      author: 'Harper Lee',
      isbn: '9780061120084',
      publishedYear: 1960,
      totalCopies: 1,
    },
  ],
  'Science Fiction': [
    {
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '9780441172719',
      publishedYear: 1965,
      totalCopies: 3,
    },
    {
      title: 'Kindred',
      author: 'Octavia E. Butler',
      isbn: '9780807083697',
      publishedYear: 1979,
      totalCopies: 2,
    },
    {
      title: 'The Left Hand of Darkness',
      author: 'Ursula K. Le Guin',
      isbn: '9780441478125',
      publishedYear: 1969,
      totalCopies: 5,
    },
    {
      title: 'Binti',
      author: 'Nnedi Okorafor',
      isbn: '9780765385253',
      publishedYear: 2015,
      totalCopies: 1,
    },
  ],
  Mystery: [
    {
      title: 'The Hound of the Baskervilles',
      author: 'Arthur Conan Doyle',
      isbn: '9780140437867',
      publishedYear: 1902,
      totalCopies: 3,
    },
    {
      title: 'And Then There Were None',
      author: 'Agatha Christie',
      isbn: '9780062073488',
      publishedYear: 1939,
      totalCopies: 2,
    },
    {
      title: 'The Girl with the Dragon Tattoo',
      author: 'Stieg Larsson',
      isbn: '9780307454546',
      publishedYear: 2005,
      totalCopies: 5,
    },
    {
      title: 'Gone Girl',
      author: 'Gillian Flynn',
      isbn: '9780307588371',
      publishedYear: 2012,
      totalCopies: 1,
    },
  ],
  'Non-Fiction': [
    {
      title: 'Sapiens',
      author: 'Yuval Noah Harari',
      isbn: '9780062316097',
      publishedYear: 2011,
      totalCopies: 3,
    },
    {
      title: 'Unbowed',
      author: 'Wangari Maathai',
      isbn: '9780307275202',
      publishedYear: 2006,
      totalCopies: 2,
    },
    {
      title: 'Clean Code',
      author: 'Robert C. Martin',
      isbn: '9780132350884',
      publishedYear: 2008,
      totalCopies: 5,
    },
    {
      title: 'Atomic Habits',
      author: 'James Clear',
      isbn: '9780735211292',
      publishedYear: 2018,
      totalCopies: 1,
    },
  ],
};

async function main() {
  // Start from a clean slate so the seed can be re-run safely.
  // Empty every table AND restart the id counters, so ids are the same after every
  // seed (books 1-16, genres 1-4, spaces 1-5), which keeps Postman requests predictable.
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Booking", "WaitlistEntry", "BorrowRequest", "Space", "ReadingListItem", "Review", "Book", "Genre", "User" RESTART IDENTITY CASCADE',
  );

  // Each genre is created once; its books are created through the relation,
  // so Prisma fills in genreId for us.
  for (const [name, books] of Object.entries(catalog)) {
    await prisma.genre.create({ data: { name, books: { create: books } } });
  }

  const librarian = await prisma.user.create({
    data: {
      email: 'librarian@library.dev',
      name: 'Lena Librarian',
      password: await hashPassword('librarian123'),
      role: 'LIBRARIAN',
    },
  });
  const patron = await prisma.user.create({
    data: {
      email: 'patron@library.dev',
      name: 'Paul Patron',
      password: await hashPassword('patron123'),
    },
  });

  const byIsbn = (isbn: string) =>
    prisma.book.findUniqueOrThrow({ where: { isbn } });
  const [dune, achebe, christie] = await Promise.all([
    byIsbn('9780441172719'),
    byIsbn('9780385474542'),
    byIsbn('9780062073488'),
  ]);

  await prisma.review.createMany({
    data: [
      {
        bookId: dune.id,
        userId: patron.id,
        rating: 5,
        comment: 'The world-building is unmatched.',
      },
      {
        bookId: achebe.id,
        userId: patron.id,
        rating: 5,
        comment: 'Powerful and beautifully written.',
      },
      {
        bookId: christie.id,
        userId: patron.id,
        rating: 4,
        comment: 'Kept me guessing to the end.',
      },
      {
        bookId: dune.id,
        userId: librarian.id,
        rating: 4,
        comment: 'Slow start, but worth it.',
      },
    ],
  });

  // ---- Study spaces (ids 1-5) ----
  await prisma.space.createMany({
    data: [
      { name: 'Room A', capacity: 4, features: 'Whiteboard' },
      { name: 'Room B', capacity: 6, features: 'Screen + HDMI' },
      { name: 'Quiet Pod 1', capacity: 1, features: 'Silent zone' },
      { name: 'Quiet Pod 2', capacity: 1, features: 'Silent zone' },
      { name: 'Seminar Room', capacity: 12, features: 'Projector' },
    ],
  });
  const roomA = await prisma.space.findUniqueOrThrow({
    where: { name: 'Room A' },
  });

  // ---- Borrow requests in different stages, so the admin pages have data ----
  const day = 24 * 60 * 60 * 1000;
  // 23:59:59.999 in Nairobi (UTC+3) on the day containing `ms`
  const endOfDayNairobi = (ms: number) =>
    new Date(
      new Date(
        `${new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })}T23:59:59.999+03:00`,
      ).getTime(),
    );
  const now = Date.now();
  const snapshot = (b: { id: number; title: string; author: string }) => ({
    bookId: b.id,
    bookTitle: b.title,
    bookAuthor: b.author,
  });
  const binti = await byIsbn('9780765385253');
  await prisma.borrowRequest.createMany({
    data: [
      // Borrowed 17 days ago, due 3 days ago: returning it now charges a fine
      {
        userId: patron.id,
        ...snapshot(dune),
        status: 'BORROWED',
        requestDate: new Date(now - 18 * day),
        borrowedAt: new Date(now - 17 * day),
        // due by the end of the day, 3 days ago (Nairobi time)
        dueDate: endOfDayNairobi(now - 3 * day),
      },
      // Waiting for a librarian
      { userId: patron.id, ...snapshot(binti), status: 'REQUESTED' },
      // Returned on time last month
      {
        userId: patron.id,
        ...snapshot(achebe),
        status: 'RETURNED',
        requestDate: new Date(now - 40 * day),
        borrowedAt: new Date(now - 39 * day),
        dueDate: endOfDayNairobi(now - 25 * day),
        returnDate: new Date(now - 27 * day),
      },
    ],
  });

  // ---- One confirmed booking tomorrow, 10:00-12:00 in Room A ----
  const tomorrow = new Date(now + day).toLocaleDateString('en-CA', {
    timeZone: 'Africa/Nairobi',
  }); // YYYY-MM-DD
  await prisma.booking.create({
    data: {
      userId: patron.id,
      spaceId: roomA.id,
      date: new Date(`${tomorrow}T00:00:00.000Z`),
      startTime: '10:00',
      endTime: '12:00',
      purpose: 'Group study',
    },
  });

  const [genres, books, users, reviews, spaces, requests, bookings] =
    await Promise.all([
      prisma.genre.count(),
      prisma.book.count(),
      prisma.user.count(),
      prisma.review.count(),
      prisma.space.count(),
      prisma.borrowRequest.count(),
      prisma.booking.count(),
    ]);
  console.log(
    `Seeded ${genres} genres, ${books} books, ${users} users, ${reviews} reviews, ` +
      `${spaces} spaces, ${requests} borrow requests, ${bookings} bookings.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
