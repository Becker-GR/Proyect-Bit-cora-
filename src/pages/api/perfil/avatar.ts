import type { APIRoute } from 'astro';
import { supabase, obtenerSesionConPerfil } from '../../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies }) => {
	try {
		const sesion = await obtenerSesionConPerfil(cookies);
		if (!sesion) {
			return new Response(JSON.stringify({ error: 'No autorizado' }), {
				status: 401,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		const formData = await request.formData();
		const archivo = formData.get('avatar') as File | null;

		if (!archivo || archivo.size === 0 || !archivo.type.startsWith('image/')) {
			return new Response(JSON.stringify({ error: 'Selecciona una imagen válida.' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		if (archivo.size > 3 * 1024 * 1024) {
			return new Response(JSON.stringify({ error: 'La imagen no debe superar 3 MB.' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		const ext = (archivo.name.split('.').pop() || 'jpg').toLowerCase();
		const ruta = `avatares/${sesion.user.id}.${ext}`;

		const { error: uploadError } = await supabase.storage
			.from('evidencias')
			.upload(ruta, archivo, {
				contentType: archivo.type,
				upsert: true,
			});

		if (uploadError) {
			return new Response(JSON.stringify({ error: 'Error al subir la imagen.' }), {
				status: 500,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		const { data: urlData } = supabase.storage.from('evidencias').getPublicUrl(ruta);
		const avatarUrl = `${urlData.publicUrl}?t=${Date.now()}`;

		const { error: dbError } = await supabase
			.from('perfiles')
			.update({ avatar_url: avatarUrl })
			.eq('id', sesion.user.id);

		if (dbError) {
			return new Response(JSON.stringify({ error: 'No se pudo guardar el avatar en tu perfil.' }), {
				status: 500,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		return new Response(JSON.stringify({ avatar_url: avatarUrl }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' },
		});
	} catch {
		return new Response(JSON.stringify({ error: 'Error al procesar la imagen.' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}
};
