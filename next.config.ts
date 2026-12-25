import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
	trailingSlash: false,
	serverExternalPackages: ['@electric-sql/pglite'],
	allowedDevOrigins: ['127.0.0.1'],
	pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
	// Lists of the old blog. Its posts are redirected in src/app/posts.
	redirects: async () => ['/posts', '/posts/etc', '/posts/programming'].map((source) => ({ source, destination: '/', permanent: true })),
	turbopack: {
		root: process.cwd()
	}
};

export default nextConfig;
