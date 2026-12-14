import type { APIRoute } from 'astro';
import { obtenerEstadoDemo } from '../../../lib/demoConfig';

export const POST: APIRoute = async ({ cookies }) => {
	const estado = obtenerEstadoDemo();

	if (estado.expirada) {
		cookies.delete('demo-invitado', { path: '/' });
		return new Response(
			JSON.stringify({ error: 'La demostración temporal de 24 horas ha finalizado.' }),
			{
				status: 403,
				headers: { 'Content-Type': 'application/json' },
			}
		);
	}

	const maxAge =
		estado.configurada && estado.expiraEnMs !== null
			? Math.max(1, Math.floor((estado.expiraEnMs - Date.now()) / 1000))
			: 60 * 60 * 24;

	cookies.set('demo-invitado', '1', {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: import.meta.env.PROD,
		maxAge,
	});

	return new Response(JSON.stringify({ success: true }), {
		status: 200,
		headers: { 'Content-Type': 'application/json' },
	});
};
