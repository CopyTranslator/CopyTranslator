import Axios from "axios";

// Translators retain this instance. Changing its agents affects the next request,
// including requests made by already-created Google and AI translators.
// The built-in engine packages declare different Axios major versions.
export const axios: any = Axios.create({ timeout: 10000, proxy: false });
