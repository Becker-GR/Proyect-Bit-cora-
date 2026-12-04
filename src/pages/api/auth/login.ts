import type { APIRoute } from 'astro';
import { createSupabaseAuthClient, createSupabaseUserClient } from '../../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies }) => {
    try {
        const { email, password } = await request.json();

        if (!email || !password) {
            return new Response(
                JSON.stringify({ error: "Ingresa tu correo y contraseña." }),
                { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
        }

        const supabaseAuth = createSupabaseAuthClient();
        const { data, error } = await supabaseAuth.auth.signInWithPassword({
            email: email.trim(),
            password,
        });

        if (error || !data.session) {
            const sinConfirmar = error?.message?.toLowerCase().includes('email not confirmed');
            return new Response(
                JSON.stringify({ error: sinConfirmar
                    ? 'Primero confirma tu correo desde el enlace que enviamos a tu bandeja.'
                    : 'Correo o contraseña incorrectos',
                }),
                { status: sinConfirmar ? 403 : 401, headers: { 'Content-Type': 'application/json' } }
            );
        }

        const { access_token, refresh_token } = data.session;
        const cookieOptions = {
            path: '/',
            httpOnly: true,
            sameSite: 'lax' as const,
            secure: import.meta.env.PROD,
            maxAge: 60 * 60 * 24 * 7,
        };

        const supabaseUsuario = createSupabaseUserClient(access_token);
        const { data: perfil, error: perfilError } = await supabaseUsuario
            .from('perfiles')
            .select('estado')
            .eq('id', data.user.id)
            .maybeSingle();

        if (perfilError) {
            console.error('Error consultando perfil en login:', perfilError.message);
            return new Response(
                JSON.stringify({ error: 'Error al validar tu perfil en la base de datos.' }),
                { status: 500, headers: { 'Content-Type': 'application/json' } }
            );
        }

        if (!perfil || perfil.estado !== 'aprobado') {
            return new Response(
                JSON.stringify({ error: 'Tu perfil aún espera confirmación de un administrador.' }),
                { status: 403, headers: { 'Content-Type': 'application/json' } }
            );
        }

        cookies.set('sb-access-token', access_token, cookieOptions);
        cookies.set('sb-refresh-token', refresh_token, cookieOptions );

        return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });
    } catch {
        return new Response(
            JSON.stringify({ error: 'Error al procesar la solicitud.' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }
};