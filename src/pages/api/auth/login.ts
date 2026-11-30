import type { APIRoute } from 'astro';
import { createSupabaseAuthClient } from '../../../lib/supabase';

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
            return new Response(
                JSON.stringify({ error: 'Correo o contraseña incorrectos' }),
                { status: 401, headers: { 'Content-Type': 'application/json' } }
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