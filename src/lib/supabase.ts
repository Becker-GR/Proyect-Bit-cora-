import { createClient } from '@supabase/supabase-js';
import type { AstroCookies } from 'astro';

const supabaseUrl =
	import.meta.env?.SUPABASE_URL ||
	import.meta.env?.PUBLIC_SUPABASE_URL ||
	process.env.SUPABASE_URL ||
	process.env.PUBLIC_SUPABASE_URL ||
	'';

const supabaseAnonKey =
	import.meta.env?.SUPABASE_ANON_KEY ||
	import.meta.env?.PUBLIC_SUPABASE_ANON_KEY ||
	process.env.SUPABASE_ANON_KEY ||
	process.env.PUBLIC_SUPABASE_ANON_KEY ||
	'';

const supabaseKey =
	import.meta.env?.SUPABASE_SERVICE_ROLE_KEY ||
	process.env.SUPABASE_SERVICE_ROLE_KEY ||
	supabaseAnonKey;

if (!supabaseUrl) {
	console.error('⚠️ ALERTA: No se encontró SUPABASE_URL en las variables de entorno. Reinicia el servidor dev (npm run dev).');
}

export const supabase = createClient(supabaseUrl, supabaseKey);

export const createSupabaseAuthClient = () =>
	createClient(supabaseUrl, supabaseAnonKey, {
		auth: { persistSession: false }
	});

export const obtenerSesion = async (cookies: AstroCookies) => {
	const accessToken = cookies.get('sb-access-token')?.value;
	const refreshToken = cookies.get('sb-refresh-token')?.value;

	if (!accessToken && !refreshToken) return  null;

	const supabaseAuth = createSupabaseAuthClient();

	if (accessToken) {
		const { data, error } = await supabaseAuth.auth.getUser(accessToken);
		if (!error && data.user) return data.user;
	}

	if (refreshToken) {
		const { data, error } = await supabaseAuth.auth.refreshSession({
			refresh_token: refreshToken,
		});

		if (!error && data.session && data.user) {
			const cookieOptions = {
				path: '/',
				httpOnly: true,
				sameSite: 'lax' as const,
				secure: import.meta.env.PROD,
				maxAge: 60 * 60 * 24 * 7,
			};
			cookies.set('sb-access-token', data.session.access_token, cookieOptions);
			cookies.set('sb-refresh-token', data.session.refresh_token, cookieOptions);
			return data.user;
		}
	}
	cookies.delete('sb-access-token', { path: '/' });
	cookies.delete('sb-refresh-token', { path: '/' });
	return null;
};