import { createHash } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { tasks } from './schema.js';

const seedTasks = [
  {
    key: 'ci-pipeline',
    title: 'Add CI pipeline for backend tests',
    description:
      'Run lint, type check, and Vitest suites on every pull request.',
    status: 'TODO',
    position: 0,
  },
  {
    key: 'auth-rate-limit',
    title: 'Add rate limiting to authentication endpoints',
    description: 'Throttle login and registration attempts per IP and account.',
    status: 'TODO',
    position: 1,
  },
  {
    key: 'task-reminders',
    title: 'Send email reminders for overdue tasks',
    description: 'Queue a notification when a task passes its due date.',
    status: 'TODO',
    position: 2,
  },
  {
    key: 'api-docs',
    title: 'Write API documentation for task endpoints',
    description: 'Document request and response schemas with OpenAPI.',
    status: 'TODO',
    position: 3,
  },
  {
    key: 'board-drag-drop',
    title: 'Build drag-and-drop task board UI',
    description:
      'Allow moving tasks between columns and reordering within a column.',
    status: 'IN_PROGRESS',
    position: 0,
  },
  {
    key: 'refresh-token-rotation',
    title: 'Implement JWT refresh token rotation',
    description: 'Rotate refresh tokens and revoke the previous token on use.',
    status: 'IN_PROGRESS',
    position: 1,
  },
  {
    key: 'task-search',
    title: 'Add task search and filtering',
    description: null,
    status: 'IN_PROGRESS',
    position: 2,
  },
  {
    key: 'query-performance',
    title: 'Optimize task queries with composite indexes',
    description: 'Review query plans for board and filter endpoints.',
    status: 'IN_PROGRESS',
    position: 3,
  },
  {
    key: 'docker-postgres',
    title: 'Configure PostgreSQL with Docker Compose',
    description:
      'Add a persistent local PostgreSQL service with a health check.',
    status: 'DONE',
    position: 0,
  },
  {
    key: 'nestjs-setup',
    title: 'Set up NestJS application with TypeScript',
    description: 'Bootstrap the backend with ESM, linting, and Vitest.',
    status: 'DONE',
    position: 1,
  },
  {
    key: 'drizzle-migrations',
    title: 'Configure Drizzle ORM and migrations',
    description:
      'Connect the pool, generate migrations, and apply them locally.',
    status: 'DONE',
    position: 2,
  },
  {
    key: 'tasks-schema',
    title: 'Create the tasks table schema',
    description: 'Add status, position, and timestamps with a composite index.',
    status: 'DONE',
    position: 3,
  },
] as const;

const TASK_NAMESPACE = Buffer.from('6ba7b8109dad11d180b400c04fd430c8', 'hex');

function deterministicUuid(key: string): string {
  const hash = createHash('sha1')
    .update(TASK_NAMESPACE)
    .update(`flowboard:task:${key}`)
    .digest();

  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;

  const hex = hash.subarray(0, 16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

async function seed(): Promise<void> {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  if (nodeEnv !== 'development') {
    throw new Error(
      `Refusing to seed: NODE_ENV is "${nodeEnv}". Seeding is only allowed in development.`,
    );
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required to seed the database.');
  }

  const pool = new Pool({ connectionString: databaseUrl });

  try {
    const db = drizzle(pool);
    const rows = seedTasks.map((task) => ({
      id: deterministicUuid(task.key),
      title: task.title,
      description: task.description,
      status: task.status,
      position: task.position,
    }));

    await db
      .insert(tasks)
      .values(rows)
      .onConflictDoUpdate({
        target: tasks.id,
        set: {
          title: sql`excluded.title`,
          description: sql`excluded.description`,
          status: sql`excluded.status`,
          position: sql`excluded.position`,
          updatedAt: sql`now()`,
        },
      });

    console.log(`Seeded ${rows.length} tasks.`);
  } finally {
    await pool.end();
  }
}

await seed();
