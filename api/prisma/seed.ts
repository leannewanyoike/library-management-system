import 'dotenv/config';
import { randomBytes, scryptSync } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error(
    'DATABASE_URL is not set. Copy .env.example to .env and fill it in.',
  );
}
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

// Never store plain-text passwords, even in seed data. Format: salt:hash
function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

type SeedBook = {
  title: string;
  author: string;
  isbn: string;
  publishedYear: number;
};

// 4 genres x 4 books = 16 books
const catalog: Record<string, SeedBook[]> = {
  Fiction: [
    {
      title: 'Things Fall Apart',
      author: 'Chinua Achebe',
      isbn: '9780385474542',
      publishedYear: 1958,
    },
    {
      title: 'Petals of Blood',
      author: "Ngũgĩ wa Thiong'o",
      isbn: '9780143039174',
      publishedYear: 1977,
    },
    {
      title: 'Half of a Yellow Sun',
      author: 'Chimamanda Ngozi Adichie',
      isbn: '9781400095209',
      publishedYear: 2006,
    },
    {
      title: 'To Kill a Mockingbird',
      author: 'Harper Lee',
      isbn: '9780061120084',
      publishedYear: 1960,
    },
  ],
  'Science Fiction': [
    {
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '9780441172719',
      publishedYear: 1965,
    },
    {
      title: 'Kindred',
      author: 'Octavia E. Butler',
      isbn: '9780807083697',
      publishedYear: 1979,
    },
    {
      title: 'The Left Hand of Darkness',
      author: 'Ursula K. Le Guin',
      isbn: '9780441478125',
      publishedYear: 1969,
    },
    {
      title: 'Binti',
      author: 'Nnedi Okorafor',
      isbn: '9780765385253',
      publishedYear: 2015,
    },
  ],
  Mystery: [
    {
      title: 'The Hound of the Baskervilles',
      author: 'Arthur Conan Doyle',
      isbn: '9780140437867',
      publishedYear: 1902,
    },
    {
      title: 'And Then There Were None',
      author: 'Agatha Christie',
      isbn: '9780062073488',
      publishedYear: 1939,
    },
    {
      title: 'The Girl with the Dragon Tattoo',
      author: 'Stieg Larsson',
      isbn: '9780307454546',
      publishedYear: 2005,
    },
    {
      title: 'Gone Girl',
      author: 'Gillian Flynn',
      isbn: '9780307588371',
      publishedYear: 2012,
    },
  ],
  'Non-Fiction': [
    {
      title: 'Sapiens',
      author: 'Yuval Noah Harari',
      isbn: '9780062316097',
      publishedYear: 2011,
    },
    {
      title: 'Unbowed',
      author: 'Wangari Maathai',
      isbn: '9780307275202',
      publishedYear: 2006,
    },
    {
      title: 'Clean Code',
      author: 'Robert C. Martin',
      isbn: '9780132350884',
      publishedYear: 2008,
    },
    {
      title: 'Atomic Habits',
      author: 'James Clear',
      isbn: '9780735211292',
      publishedYear: 2018,
    },
  ],
};

async function main() {
  // Start from a clean slate so the seed can be re-run safely.
  // Delete children before parents because of the foreign keys.
  await prisma.review.deleteMany();
  await prisma.book.deleteMany();
  await prisma.genre.deleteMany();
  await prisma.user.deleteMany();

  // Each genre is created once; its books are created through the relation,
  // so Prisma fills in genreId for us.
  for (const [name, books] of Object.entries(catalog)) {
    await prisma.genre.create({ data: { name, books: { create: books } } });
  }

  const librarian = await prisma.user.create({
    data: {
      email: 'librarian@library.dev',
      name: 'Lena Librarian',
      password: hashPassword('librarian123'),
      role: 'LIBRARIAN',
    },
  });
  const patron = await prisma.user.create({
    data: {
      email: 'patron@library.dev',
      name: 'Paul Patron',
      password: hashPassword('patron123'),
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

  const [genres, books, users, reviews] = await Promise.all([
    prisma.genre.count(),
    prisma.book.count(),
    prisma.user.count(),
    prisma.review.count(),
  ]);
  console.log(
    `Seeded ${genres} genres, ${books} books, ${users} users, ${reviews} reviews.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
