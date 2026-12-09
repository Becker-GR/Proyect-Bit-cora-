import type { APIRoute, AstroCookies } from 'astro';
import { supabase, obtenerSesionConPerfil } from '../../../lib/supabase';

const json = (body: object, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});

const verificarAdmin = async (cookies: AstroCookies) => {
	const sesion = await obtenerSesionConPerfil(cookies);
	if (!sesion) return { sesion: null, error: json({ error: 'No autorizado' }, 401) };
	if (sesion.perfil.rol !== 'admin') {
		return { sesion: null, error: json({ error: 'Requiere permisos de administrador' }, 403) };
	}
	return { sesion, error: null };
};

export const GET: APIRoute = async ({ cookies }) => {
	const { error } = await verificarAdmin(cookies);
	if (error) return error;

	const { data, error: dbError } = await supabase
		.from('perfiles')
		.select('id, nombre, email, puesto, rol, estado, puede_crear, puede_editar, puede_eliminar, created_at')
		.order('created_at', { ascending: false });

	if (dbError) return json({ error: dbError.message }, 500);
	return json({ usuarios: data || [] });
};

export const PATCH: APIRoute = async ({ request, cookies }) => {
	const { sesion, error } = await verificarAdmin(cookies);
	if (error || !sesion) return error!;

	try {
		const { id, accion, rol, puesto, puede_crear, puede_editar, puede_eliminar } = await request.json();
		if (!id) return json({ error: 'ID requerido' }, 400);

		const cambios: Record<string, string | boolean> = {};

		if (accion === 'aprobar') {
			const esAdminNuevo = rol === 'admin';
			cambios.estado = 'aprobado';
			cambios.rol = esAdminNuevo ? 'admin' : 'tecnico';
			if (esAdminNuevo) {
				cambios.puede_crear = true;
				cambios.puede_editar = true;
				cambios.puede_eliminar = true;
			}
		} else if (accion === 'actualizar') {
			if (rol === 'admin' || rol === 'tecnico') {
				if (id === sesion.user.id && rol !== 'admin') {
					return json({ error: 'No puedes quitarte tu propio rol de administrador.' }, 400);
				}
				cambios.rol = rol;
				if (rol === 'admin') {
					cambios.puede_crear = true;
					cambios.puede_editar = true;
					cambios.puede_eliminar = true;
				}
			}
			if (typeof puesto === 'string' && puesto.trim()) {
				cambios.puesto = puesto.trim();
			}
		} else if (accion === 'permisos') {
			const { data: objetivo } = await supabase
				.from('perfiles')
				.select('rol')
				.eq('id', id)
				.maybeSingle();

			if (!objetivo) {
				return json({ error: 'Usuario no encontrado.' }, 404);
			}
			if (objetivo.rol === 'admin') {
				return json({ error: 'Los administradores tienen todos los permisos activos.' }, 400);
			}

			if (typeof puede_crear === 'boolean') cambios.puede_crear = puede_crear;
			if (typeof puede_editar === 'boolean') cambios.puede_editar = puede_editar;
			if (typeof puede_eliminar === 'boolean') cambios.puede_eliminar = puede_eliminar;

			if (Object.keys(cambios).length === 0) {
				return json({ error: 'No se especificaron permisos válidos.' }, 400);
			}
		} else {
			return json({ error: 'Acción no válida' }, 400);
		}

		const { data, error: updateError } = await supabase
			.from('perfiles')
			.update(cambios)
			.eq('id', id)
			.select('id, nombre, email, puesto, rol, estado, puede_crear, puede_editar, puede_eliminar, created_at')
			.single();

		if (updateError) return json({ error: updateError.message }, 500);

		if (data) {
			await supabase.auth.admin.updateUserById(id, {
				user_metadata: { nombre: data.nombre, puesto: data.puesto },
			});
		}

		return json({ usuario: data });
	} catch {
		return json({ error: 'Error al procesar la actualización.' }, 500);
	}
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
	const { sesion, error } = await verificarAdmin(cookies);
	if (error || !sesion) return error!;

	try {
		const { id } = await request.json();
		if (!id) return json({ error: 'ID requerido' }, 400);
		if (id === sesion.user.id) {
			return json({ error: 'No puedes eliminar tu propia cuenta activa.' }, 400);
		}

		const { error: authError } = await supabase.auth.admin.deleteUser(id);
		if (authError) {
			const { error: dbError } = await supabase.from('perfiles').delete().eq('id', id);
			if (dbError) return json({ error: authError.message }, 500);
		}

		return json({ success: true });
	} catch {
		return json({ error: 'Error al eliminar el usuario.' }, 500);
	}
};
