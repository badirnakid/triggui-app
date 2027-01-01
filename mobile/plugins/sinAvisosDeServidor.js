// Los avisos de Triggui los programa el teléfono: no llegan de ningún servidor. expo-notifications pide de todos modos el permiso de Apple para avisos de servidor (aps-environment), y con él la compilación
// exige un perfil nuevo firmado con esa capacidad. Aquí se quita; va antes que expo-notifications en app.json, porque el que se escribe primero corre al último. Si algún día los avisos salen de un servidor, se borra este archivo y se renueva el perfil en la cuenta de Apple.
const { withEntitlementsPlist } = require('@expo/config-plugins');
module.exports = (config) => withEntitlementsPlist(config, (c) => { delete c.modResults['aps-environment']; return c; });
