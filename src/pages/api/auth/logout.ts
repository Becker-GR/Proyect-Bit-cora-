import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ cookies }) => {
	cookies.delete('demo-invitado', { path: '/' });
	cookies.delete('sb-access-token', { path: '/' });
	cookies.delete('sb-refresh-token', { path: '/' });

	return new Response(JSON.stringify({ success: true }), {
		status: 200,
		headers: { 'Content-Type': 'application/json' },
	});
};
