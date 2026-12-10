import type { APIRoute } from "astro";
import { supabase, obtenerSesionConPerfil } from "../../../lib/supabase";

const TEMAS_VALIDOS = ['teal', 'ambar', 'rosa', 'esmeralda', 'violeta', 'rubi'];

export const PATCH: APIRoute = async ({ request, cookies }) => {
    try {
        const sesion = await obtenerSesionConPerfil(cookies);
        if (!sesion) {
            return new Response(JSON.stringify({ error: 'No autorizado' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const { tema } = await request.json();
        if (!TEMAS_VALIDOS.includes(tema)) {
            return new Response(JSON.stringify({ error: 'Tema no valido' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const { error } = await supabase
            .from('perfiles')
            .update({ tema })
            .eq('id', sesion.user.id);

        if (error) {
            return new Response(JSON.stringify({ error: 'No se pudo guardar el tema.' }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        return new Response(JSON.stringify({ tema }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });
    } catch {
        return new Response(JSON.stringify({ error: 'Error al procesar la solicitud.' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
};