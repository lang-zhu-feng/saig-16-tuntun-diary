'use strict'
const path=require('node:path'),os=require('node:os')
const port=Number(process.env.TUNTUN_PORT||8616)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('TUNTUN_PORT 必须在 1024 到 65535 之间')
const root=path.resolve(process.env.TUNTUN_DATA||path.join(process.env.LOCALAPPDATA||os.homedir(),'Tuntun16'))
module.exports={port,root,host:'127.0.0.1',edition:'tt16-09'}
