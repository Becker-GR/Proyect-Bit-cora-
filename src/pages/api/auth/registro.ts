import type { APIRoute } from "astro";
import { randomBytes } from "node:crypto";
import { supabase, createSupabaseAuthClient } from "../../../lib/supabase";

export const POST: APIRoute = async ({ request }) => {
    try {
        const { nombre, email, puesto } = await request.json();

        const nombreLimpio = (nombre || '').trim();
        const emailLimpio = (email || '').trim().toLowerCase();
        const puestoLimpio = (puesto || '').trim();

        if (!nombreLimpio || !emailLimpio || !puestoLimpio) {
            return new Response(
                JSON.stringify({ error: 'Completa tu nombre, correo y área.' }),
                    { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
        }

        const { data: existente } = await supabase
            .from('perfiles')
            .select('id, estado')
            .eq('email', emailLimpio)
            .maybeSingle();
            
        if (existente) {
            const mensaje = 
                existente.estado === 'pendiente'
                    ? 'Ya existe una solicitud con este correo esperando confirmación.'
                    : 'Este correo ya está registrado. Intenta iniciar sesión.';
            return new Response(JSON.stringify({ error: mensaje }), {
                status: 409,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const supabaseAuth = createSupabaseAuthClient();
        const origin = new URL(request.url).origin;
        // Contraseña temporal aleatoria; el usuario define la suya al abrir el enlace de verificación
        const passwordTemporal = `${randomBytes(24).toString('base64url')}Aa1!`;

        const { data: authData, error: authError } = await supabaseAuth.auth.signUp({
            email: emailLimpio,
            password: passwordTemporal,
            options: {
                data: {
                    nombre: nombreLimpio,
                    puesto: puestoLimpio,
                },
                emailRedirectTo: `${origin}/activar-cuenta`
            },
        });

        if (authError || !authData.user) {
            const msg = authError?.message?.toLowerCase().includes('rate limit')
                ? 'Límite de correos alcanzado. Espera unos minutos e intenta de nuevo.'
                : authError?.message || 'No se pudo crear el usuario.';
            return new Response(
                JSON.stringify({ error: msg }),
                { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
        }

        if (authData.user.identities && authData.user.identities.length === 0) {
            return new Response(
                JSON.stringify({ error: 'Este correo ya está registrado o esperando confirmación.' }),
				{ status: 409, headers: { 'Content-Type': 'application/json' } }
            );
        }

        const { error: perfilError } = await supabase.from('perfiles').insert({
            id: authData.user.id,
            nombre: nombreLimpio,
            email: emailLimpio,
            puesto: puestoLimpio,
            rol: 'tecnico',
            estado: 'pendiente',
        });

        if (perfilError) {
            await supabase.auth.admin.deleteUser(authData.user.id);
            return new Response(
                JSON.stringify({ error: 'No se pudo registrar la solicitud de perfil.' }),
                { status: 500, headers: {'Content-Type': 'application/json' } }
            );
        }

        return new Response(JSON.stringify({ success: true }), {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
        });

    } catch {
        return new Response(JSON.stringify({ error: 'Error al procesar la solicitud del perfil' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
};