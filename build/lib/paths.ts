import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../..', import.meta.url));

export const paths = {
  root,
  src: join(root, 'src'),
  pages: join(root, 'src', 'pages'),
  partials: join(root, 'src', 'partials'),
  css: join(root, 'src', 'css'),
  ts: join(root, 'src', 'ts'),
  static: join(root, 'src', 'static'),
  img: join(root, 'src', 'assets', 'img'),
  content: join(root, 'content'),
  posts: join(root, 'content', 'posts'),
  data: join(root, 'build', 'data'),
  dist: join(root, 'dist'),
  distImg: join(root, 'dist', 'img'),
  cache: join(root, '.cache'),
  imgCache: join(root, '.cache', 'img'),
};
