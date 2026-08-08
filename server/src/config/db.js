import mongoose from 'mongoose'
import dns from 'dns'

// Fix querySrv ECONNREFUSED on local Wi-Fi / ISPs by using Google/Cloudflare DNS
try {
  dns.setServers(['8.8.8.8', '1.1.1.1'])
} catch (err) {
  // Fallback to default DNS if OS restricts custom DNS servers
}

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI)
    console.log(`MongoDB connected: ${conn.connection.host}`)
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`)
    process.exit(1)
  }
}

export default connectDB
