import express from "express"
import { PORT } from "./config/configServices.js";

import bootstrap from "./src/appController.js";
const app = express();
await bootstrap(app , express);
app.listen( PORT , (req , res )=>{
    console.log(`server is listening on port ${PORT}`)
})

