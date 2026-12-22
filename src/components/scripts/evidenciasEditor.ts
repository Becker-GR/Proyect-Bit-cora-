interface SlotFoto {
	input: HTMLInputElement | null;
	previewBox: HTMLElement | null;
	imgPreview: HTMLImageElement | null;
	nombreFoto: HTMLElement | null;
	btnQuitar: HTMLElement | null;
	btnVerPreview: HTMLElement | null;
	dataUrl: string;
	etiqueta: string;
	campoArchivo: string;
	campoEliminar: string;
}

/**
 * Administra los dos campos opcionales de evidencia fotográfica en el modal de bitácora.
 */
export const inicializarEvidenciasEditor = () => {
	const crearSlot = (sufijo: '' | '-2', numero: 1 | 2): SlotFoto => ({
		input: document.getElementById(`input-foto${sufijo}`) as HTMLInputElement | null,
		previewBox: document.getElementById(`preview-foto-box${sufijo}`),
		imgPreview: document.getElementById(`img-preview${sufijo}`) as HTMLImageElement | null,
		nombreFoto: document.getElementById(`nombre-foto${sufijo}`),
		btnQuitar: document.getElementById(`btn-quitar-foto${sufijo}`),
		btnVerPreview: document.getElementById(`btn-ver-preview${sufijo}`),
		dataUrl: '',
		etiqueta: `Foto ${numero}`,
		campoArchivo: numero === 1 ? 'foto' : 'foto2',
		campoEliminar: numero === 1 ? 'eliminarFoto' : 'eliminarFoto2',
	});

	const slots: [SlotFoto, SlotFoto] = [crearSlot('', 1), crearSlot('-2', 2)];

	const mostrarPreview = (slot: SlotFoto, src: string, nombre: string) => {
		slot.dataUrl = src;
		if (slot.imgPreview) slot.imgPreview.src = src;
		if (slot.nombreFoto) slot.nombreFoto.textContent = nombre;
		slot.previewBox?.classList.remove('hidden');
		slot.previewBox?.classList.add('flex');
	};

	const limpiarSlot = (slot: SlotFoto) => {
		slot.dataUrl = '';
		if (slot.input) slot.input.value = '';
		if (slot.imgPreview) slot.imgPreview.src = '';
		if (slot.nombreFoto) slot.nombreFoto.textContent = '';
		slot.previewBox?.classList.remove('flex');
		slot.previewBox?.classList.add('hidden');
	};

	slots.forEach((slot, idx) => {
		slot.input?.addEventListener('change', () => {
			const file = slot.input?.files?.[0];
			if (!file) return;

			const reader = new FileReader();
			reader.onload = (e) => {
				const src = (e.target?.result as string) || '';
				mostrarPreview(slot, src, file.name);
			};
			reader.readAsDataURL(file);
		});

		slot.btnQuitar?.addEventListener('click', (e) => {
			e.preventDefault();
			limpiarSlot(slot);
		});

		slot.btnVerPreview?.addEventListener('click', () => {
			const imagenes = slots
				.map((s) => s.dataUrl || s.imgPreview?.src || '')
				.filter((url) => Boolean(url));
			const srcActual = slot.dataUrl || slot.imgPreview?.src || '';
			if (!srcActual || imagenes.length === 0) return;

			const indiceInicial = Math.max(0, imagenes.indexOf(srcActual));
			const nombre = slot.nombreFoto?.textContent?.trim() || slot.etiqueta;
			window.dispatchEvent(
				new CustomEvent('abrir-visor-evidencia', {
					detail: {
						src: srcActual,
						imagenes,
						indiceInicial,
						titulo: 'Vista previa de evidencia',
						subtitulo: `${nombre} • Sin guardar aún`,
					},
				})
			);
		});

		void idx;
	});

	const limpiarFotos = () => {
		slots.forEach(limpiarSlot);
	};

	const cargarDesdeTarjeta = (tarjeta: HTMLElement) => {
		const url1 = tarjeta.dataset.evidencia1 || tarjeta.querySelector<HTMLImageElement>('[data-slot="evidencia"] img')?.src || '';
		const url2 = tarjeta.dataset.evidencia2 || '';
		const urls = [url1, url2];

		slots.forEach((slot, idx) => {
			const url = urls[idx];
			if (url) {
				if (slot.input) slot.input.value = '';
				mostrarPreview(slot, url, `${slot.etiqueta} adjunta`);
			} else {
				limpiarSlot(slot);
			}
		});
	};

	const prepararFormData = (formData: FormData, esEdicion: boolean) => {
		slots.forEach((slot) => {
			const archivo = slot.input?.files?.[0];
			if (archivo) {
				formData.append(slot.campoArchivo, archivo);
			} else if (esEdicion && !slot.dataUrl) {
				formData.append(slot.campoEliminar, 'true');
			}
		});
	};

	const obtenerDataUrls = (): [string, string] => [slots[0].dataUrl, slots[1].dataUrl];

	return {
		limpiarFotos,
		cargarDesdeTarjeta,
		prepararFormData,
		obtenerDataUrls,
	};
};
