import type { APIRoute } from 'astro';
import { supabase, obtenerSesionConPerfil, obtenerPermisos } from '../../lib/supabase';

const json = (body: object, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});

export const GET: APIRoute = async ({ cookies }) => {
	const sesion = await obtenerSesionConPerfil(cookies);
	if (!sesion) return json({ error: 'No autorizado' }, 401);

	const { data, error } = await supabase
		.from('tipos_servicio')
		.select('id, nombre')
		.order('nombre', { ascending: true });

	if (error) return json({ error: error.message }, 500);
	return json({ tipos: data || [] });
};

export const POST: APIRoute = async ({ request, cookies }) => {
	try {
		const sesion = await obtenerSesionConPerfil(cookies);
		if (!sesion) return json({ error: 'No autorizado' }, 401);

		const permisos = obtenerPermisos(sesion.perfil);
		if (!permisos.puedeCrear) {
			return json({ error: 'No tienes permiso para agregar tipos de servicio.' }, 403);
		}

		const { nombre } = await request.json();
		const nombreLimpio = typeof nombre === 'string' ? nombre.trim().replace(/\s+/g, ' ') : '';

		if (!nombreLimpio || nombreLimpio.length < 3 || nombreLimpio.length > 60) {
			return json({ error: 'Escribe un nombre válido (entre 3 y 60 caracteres).' }, 400);
		}

		const { data, error } = await supabase
			.from('tipos_servicio')
			.insert({ nombre: nombreLimpio })
			.select('id, nombre')
			.single();

		if (error) {
			if (error.code === '23505') {
				return json({ error: 'Ese tipo de servicio ya existe en la lista.' }, 409);
			}
			return json({ error: error.message }, 400);
		}

		return json({ success: true, tipo: data }, 201);
	} catch {
		return json({ error: 'Error al guardar el tipo de servicio.' }, 500);
	}
};
