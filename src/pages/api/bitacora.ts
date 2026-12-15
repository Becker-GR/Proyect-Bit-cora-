import type { APIRoute, AstroCookies } from 'astro';
import {
	supabase,
	obtenerSesionConPerfil,
	obtenerPermisos,
	esDuenoRegistro,
} from '../../lib/supabase';

const respuestaJson = (body: object, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});

const verificarAcceso = async (cookies: AstroCookies) => {
	const sesion = await obtenerSesionConPerfil(cookies);
	if (!sesion) {
		return {
			user: null,
			perfil: null,
			permisos: obtenerPermisos(null),
			errorResponse: respuestaJson({ error: 'No autorizado' }, 401),
		};
	}
	return {
		user: sesion.user,
		perfil: sesion.perfil,
		permisos: obtenerPermisos(sesion.perfil),
		errorResponse: null,
	};
};

const verificarPropiedadRegistro = async (
	id: string | number,
	userId: string,
	nombrePerfil: string,
	esAdmin: boolean,
	accion: 'editar' | 'eliminar'
) => {
	if (esAdmin) return null;

	const { data: registroActual, error } = await supabase
		.from('bitacora')
		.select('id, user_id, perfil_tecnico')
		.eq('id', id)
		.maybeSingle();

	if (error) {
		return respuestaJson({ error: error.message }, 500);
	}
	if (!registroActual) {
		return respuestaJson({ error: 'Registro no encontrado' }, 404);
	}
	if (!esDuenoRegistro(registroActual, userId, nombrePerfil)) {
		return respuestaJson(
			{ error: `Solo puedes ${accion} registros creados por ti.` },
			403
		);
	}
	return null;
};

export const GET: APIRoute = async ({ cookies }) => {
	const { errorResponse } = await verificarAcceso(cookies);
	if (errorResponse) return errorResponse;

	const { data, error } = await supabase
		.from('bitacora')
		.select('*')
		.order('created_at', { ascending: false });

	if (error) {
		return new Response(JSON.stringify({ error: error.message }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	return new Response(JSON.stringify(data), {
		status: 200,
		headers: { 'Content-Type': 'application/json' },
	});
};

export const POST: APIRoute = async ({ request, cookies }) => {
	try {
		const { user, perfil, permisos, errorResponse } = await verificarAcceso(cookies);
		if (errorResponse) return errorResponse;

		if (!permisos.puedeCrear) {
			return respuestaJson({ error: 'No tienes permiso para crear registros.' }, 403);
		}

		const formData = await request.formData();

		const fecha = formData.get('fecha')?.toString() || '';
		const sucursal = formData.get('sucursal')?.toString() || '';
		const area = formData.get('area')?.toString() || '';
		const persona = formData.get('persona')?.toString().trim() || null;
		const tipoEquipo = formData.get('tipoEquipo')?.toString() || '';
		const marcaModelo = formData.get('marcaModelo')?.toString() || '';
		const serie = formData.get('serie')?.toString().trim() || null;
		const tipoServicio = formData.get('tipoServicio')?.toString() || '';
		const descripcion = formData.get('descripcion')?.toString().trim() || null;
		const estatus = formData.get('estatus')?.toString() || 'Pendiente';
		const perfilTecnico =
			perfil?.nombre ||
			user?.email?.split('@')[0] ||
			'Admin TI';

		let evidencia_url: string | null = null;
		const foto = formData.get('foto') as File | null;

		if (foto && foto.size > 0 && foto.name) {
			const extension = foto.name.split('.').pop() || 'jpg';
			const nombreArchivo = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${extension}`;

			const { data: uploadData, error: uploadError } = await supabase.storage
				.from('evidencias')
				.upload(nombreArchivo, foto, {
					contentType: foto.type,
					upsert: true,
				});

			if (!uploadError && uploadData) {
				const { data: urlData } = supabase.storage
					.from('evidencias')
					.getPublicUrl(nombreArchivo);
				evidencia_url = urlData.publicUrl;
			} else if (uploadError) {
				console.error('Error subiendo imagen a bucket evidencias:', uploadError);
			}
		}

		const { data, error } = await supabase
			.from('bitacora')
			.insert([
				{
					fecha,
					sucursal,
					area,
					trabajador_asignado: persona,
					tipo_equipo: tipoEquipo,
					marca_modelo: marcaModelo,
					num_serie: serie,
					tipo_servicio: tipoServicio,
					estatus,
					descripcion,
					perfil_tecnico: perfilTecnico,
					user_id: user?.id || null,
					evidencia_url,
				},
			])
			.select()
			.single();

		if (error) {
			return new Response(JSON.stringify({ error: error.message }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		return new Response(JSON.stringify({ success: true, data }), {
			status: 201,
			headers: { 'Content-Type': 'application/json' },
		});
	} catch (err: any) {
		return new Response(JSON.stringify({ error: err.message }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}
};

export const PUT: APIRoute = async ({ request, cookies }) => {
	try {
		const { user, perfil, permisos, errorResponse } = await verificarAcceso(cookies);
		if (errorResponse) return errorResponse;

		if (!permisos.puedeEditar) {
			return respuestaJson({ error: 'No tienes permiso para editar registros.' }, 403);
		}

		const formData = await request.formData();
		const id = formData.get('id');

		if (!id) {
			return respuestaJson({ error: 'ID es requerido para actualizar' }, 400);
		}

		const errorPropiedad = await verificarPropiedadRegistro(
			id.toString(),
			user!.id,
			perfil!.nombre,
			permisos.esAdmin,
			'editar'
		);
		if (errorPropiedad) return errorPropiedad;

		const updates: Record<string, any> = {};
		if (formData.has('fecha')) updates.fecha = formData.get('fecha')?.toString();
		if (formData.has('sucursal')) updates.sucursal = formData.get('sucursal')?.toString();
		if (formData.has('area')) updates.area = formData.get('area')?.toString();
		if (formData.has('persona')) {
			updates.trabajador_asignado = formData.get('persona')?.toString().trim() || null;
		}
		if (formData.has('tipoEquipo')) updates.tipo_equipo = formData.get('tipoEquipo')?.toString();
		if (formData.has('marcaModelo')) updates.marca_modelo = formData.get('marcaModelo')?.toString();
		if (formData.has('serie')) {
			updates.num_serie = formData.get('serie')?.toString().trim() || null;
		}
		if (formData.has('tipoServicio')) updates.tipo_servicio = formData.get('tipoServicio')?.toString();
		if (formData.has('estatus')) updates.estatus = formData.get('estatus')?.toString();
		if (formData.has('descripcion')) {
			updates.descripcion = formData.get('descripcion')?.toString().trim() || null;
		}
		if (formData.has('perfilTecnico')) updates.perfil_tecnico = formData.get('perfilTecnico')?.toString();

		const foto = formData.get('foto') as File | null;
		if (foto && foto.size > 0 && foto.name) {
			const extension = foto.name.split('.').pop() || 'jpg';
			const nombreArchivo = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${extension}`;

			const { data: uploadData, error: uploadError } = await supabase.storage
				.from('evidencias')
				.upload(nombreArchivo, foto, {
					contentType: foto.type,
					upsert: true,
				});

			if (!uploadError && uploadData) {
				const { data: urlData } = supabase.storage
					.from('evidencias')
					.getPublicUrl(nombreArchivo);
				updates.evidencia_url = urlData.publicUrl;
			}
		} else if (formData.get('eliminarFoto') === 'true') {
			updates.evidencia_url = null;
		}

		const { data, error } = await supabase
			.from('bitacora')
			.update(updates)
			.eq('id', id)
			.select()
			.single();

		if (error) {
			return new Response(JSON.stringify({ error: error.message }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		return new Response(JSON.stringify({ success: true, data }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' },
		});
	} catch (err: any) {
		return new Response(JSON.stringify({ error: err.message }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
	try {
		const { user, perfil, permisos, errorResponse } = await verificarAcceso(cookies);
		if (errorResponse) return errorResponse;

		if (!permisos.puedeEliminar) {
			return respuestaJson({ error: 'No tienes permiso para eliminar registros.' }, 403);
		}

		const { id } = await request.json();

		if (!id) {
			return respuestaJson({ error: 'ID es requerido' }, 400);
		}

		const errorPropiedad = await verificarPropiedadRegistro(
			id,
			user!.id,
			perfil!.nombre,
			permisos.esAdmin,
			'eliminar'
		);
		if (errorPropiedad) return errorPropiedad;

		const { error } = await supabase
			.from('bitacora')
			.delete()
			.eq('id', id);

		if (error) {
			return new Response(JSON.stringify({ error: error.message }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		return new Response(JSON.stringify({ success: true }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' },
		});
	} catch (err: any) {
		return new Response(JSON.stringify({ error: err.message }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}
};
