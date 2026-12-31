import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

test('auto-fix removes duplicate choices and keeps the rest of the file', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'build-questions-'));
  const source = path.join(root, 'questions', 'a', 'q1.md');
  const body = '\nPick two.\n\n---\n\nBecause.\n';

  fs.mkdirSync(path.dirname(source), { recursive: true });
  fs.writeFileSync(
    source,
    `---\ncomplexity: H\nchoices:\n  - One\n  - one\n  - Two\nanswers:\n  - Two\n---\n${body}`
  );

  const build = () => {
    execFileSync(process.execPath, ['scripts/build-questions.js', '--auto-fix'], {
      env: {
        ...process.env,
        QUESTIONS_FOLDER: path.join(root, 'questions'),
        PUBLIC_FOLDER: path.join(root, 'out'),
      },
    });
    return JSON.parse(fs.readFileSync(path.join(root, 'out', 'data', 'a', 'questions.json')));
  };

  const [first] = build();
  const [second] = build();

  expect(first).toEqual(second);
  expect(second).toMatchObject({
    question: 'Pick two.',
    explanation: 'Because.',
    complexity: 'H',
    choices: [{ label: 'One' }, { label: 'Two', answer: true }],
  });
  expect(fs.readFileSync(source, 'utf8')).toContain(body);

  fs.rmSync(root, { recursive: true, force: true });
});
