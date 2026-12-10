import type { APIRoute } from 'astro';
import { supabase, createSupabaseAuthClient } from '../../../lib/supabase';

const json = (body: object, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});

export const POST: APIRoute = async ({ request }) => {
	try {
		const { accessToken, tokenHash, type, password } = await request.json();

		if (typeof password !== 'string' || password.length < 6) {
			return json({ error: 'La contraseña debe tener al menos 6 caracteres.' }, 400);
		}

		const supabaseAuth = createSupabaseAuthClient();
		let userId = '';

		if (typeof accessToken === 'string' && accessToken.trim()) {
			const { data, error } = await supabaseAuth.auth.getUser(accessToken.trim());
			if (error || !data.user) {
				return json({ error: 'El enlace de verificación expiró o no es válido.' }, 401);
			}
			userId = data.user.id;
		} else if (typeof tokenHash === 'string' && tokenHash.trim()) {
			const otpType =
				typeof type === 'string' && type.trim() ? type.trim() : 'signup';
			const { data, error } = await supabaseAuth.auth.verifyOtp({
				token_hash: tokenHash.trim(),
				type: otpType as 'signup' | 'invite' | 'recovery' | 'email',
			});
			if (error || !data.user) {
				return json({ error: 'El enlace de verificación expiró o ya fue utilizado.' }, 401);
			}
			userId = data.user.id;
		} else {
			return json({ error: 'Falta el token de verificación en el enlace.' }, 400);
		}

		const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
			password,
			email_confirm: true,
		});

		if (updateError) {
			return json(
				{ error: updateError.message || 'No se pudo guardar la contraseña.' },
				400
			);
		}

		const { data: perfil } = await supabase
			.from('perfiles')
			.select('estado')
			.eq('id', userId)
			.maybeSingle();

		return json({
			success: true,
			aprobado: perfil?.estado === 'aprobado',
		});
	} catch {
		return json({ error: 'Error al procesar la activación de la cuenta.' }, 500);
	}
};
