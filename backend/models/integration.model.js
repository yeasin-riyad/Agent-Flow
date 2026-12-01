import mongoose from "mongoose";



const integrationSchema= new mongoose.Schema({
    userId:{},
    provider:{
        enum:["google","instagram"]
    },
    services:[{
        enum:["gmail","google_calender","instagram"]
    }],
    providerAccountId:{

    },
    account:{
        email:{
            type:String,
            lowercase:true,
            trim:true
        },
        username:{

        },
        displayName:{

        }
    },
    tokens:{
        accessToken:{
            type:String,
            select:false

        },
        refreshToke:{

        },
        expiresAt:{

        }
    },

    scopes:[
        
    ],
    status:{
        type:String,
        enum:["connected","expired","revoked","error"],
        default:"connected"
    },

    connectedAt:{
        type:Date,
        default:date.now()
    },
    lastUsedAt:{

    },
    metaData:{
        type:mongoose.Schema.Types.Mixed,
        default:{},
    }

},{timestaps:true})