const path = require("node:path");
const command = process.argv[2];

if (command === "start") {
    const settings = require("../../SourceApi/ReStore.Api/appsettings.Development.json");
    process.env.PORT ??= String(settings.Storefront.DevServerPort);
    process.env.REACT_APP_API_URL = settings.Storefront.ApiBaseUrl;
} else if (command === "build") {
    const settings = require("../../SourceApi/ReStore.Api/appsettings.json");
    process.env.REACT_APP_API_URL = settings.Storefront.ApiBaseUrl;
    process.env.BUILD_PATH ??= path.resolve(__dirname, "../../SourceApi/ReStore.Api/wwwroot");
} else {
    throw new Error("Expected start or build");
}

require("react-scripts/scripts/" + command);