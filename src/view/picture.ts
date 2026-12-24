// Fetches a picture, made smaller where this device cannot hold it.
export async function fetchPicture(url: string, widest = Infinity): Promise<ImageBitmap> {
	const response = await fetch(url);
	if (!response.ok) throw new Error('A picture did not load. Check the connection and reload.');
	const picture = await createImageBitmap(await response.blob());
	if (picture.width <= widest) return picture;
	const resizeHeight = Math.round((picture.height * widest) / picture.width);
	const smaller = await createImageBitmap(picture, { resizeWidth: widest, resizeHeight, resizeQuality: 'high' });
	picture.close();
	return smaller;
}

export async function loadPicture(gl: WebGL2RenderingContext, url: string, widest = Infinity): Promise<WebGLTexture> {
	const picture = await fetchPicture(url, Math.min(widest, gl.getParameter(gl.MAX_TEXTURE_SIZE)));
	const texture = gl.createTexture();
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texStorage2D(gl.TEXTURE_2D, 1, gl.SRGB8_ALPHA8, picture.width, picture.height);
	gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, picture);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	picture.close();
	return texture;
}
