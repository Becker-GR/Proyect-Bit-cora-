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

export const createSupabaseUserClient = (accessToken: string) =>
	createClient(supabaseUrl, supabaseAnonKey, {
		auth: { persistSession: false },
		global: {
			headers: { Authorization: `Bearer ${accessToken}` },
		},
	});

export interface PerfilUsuario {
	id: string;
	nombre: string;
	email: string;
	puesto: string;
	rol: 'admin' | 'tecnico';
	estado: 'pendiente' | 'aprobado';
	avatar_url?: string | null;
	tema?: 'teal' | 'ambar' | 'rosa' | 'esmeralda';
	created_at?: string;
}

export const obtenerSesionConPerfil = async (cookies: AstroCookies) => {
	const accessToken = cookies.get('sb-access-token')?.value;
	const refreshToken = cookies.get('sb-refresh-token')?.value;

	if (!accessToken && !refreshToken) return null;

	const supabaseAuth = createSupabaseAuthClient();
	let user = null;
	let tokenActual = accessToken || '';

	if (accessToken) {
		const { data, error } = await supabaseAuth.auth.getUser(accessToken);
		if (!error && data.user) user = data.user;
	}

	if (!user && refreshToken) {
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
			user = data.user;
			tokenActual = data.session.access_token;
		}
	}
	if (!user || !tokenActual) {
		cookies.delete('sb-access-token', { path: '/' });
		cookies.delete('sb-refresh-token', { path: '/' });
		return null;
	}

	const supabaseUsuario = createSupabaseUserClient(tokenActual);
	const { data: perfil, error: perfilError } = await supabaseUsuario
		.from('perfiles')
		.select('id, nombre, email, puesto, rol, estado, avatar_url, tema')
		.eq('id', user.id)
		.maybeSingle();

	if (perfilError) {
		console.error('Error leyendo perfil de usuario:', perfilError.message);
	}

	if (!perfil || perfil.estado !== 'aprobado') {
		cookies.delete('sb-access-token', { path: '/' });
		cookies.delete('sb-refresh-token', { path: '/' });
		return null;
	}

	return { user, perfil: perfil as PerfilUsuario };
};

export const obtenerSesion = async (cookies: AstroCookies) => {
	const sesion = await obtenerSesionConPerfil(cookies);
		return sesion?.user ?? null;
};