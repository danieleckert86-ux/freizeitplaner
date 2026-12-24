import type { Metadata } from 'next';
import './globals.css';
import {HiddenFindsProvider} from '../components/HiddenFinds';
export const metadata:Metadata={title:'Alltagsblick · Augsburg',description:'Dein Alltag in Augsburg: Wetter, Freizeit, Nachrichten, Wochenziele, Wohn- und Gartenradar sowie Jobradar an einem Ort.',icons:{icon:[{url:'/favicon.ico?v=4',type:'image/x-icon',sizes:'16x16 32x32 48x48 64x64 128x128 256x256'},{url:'/favicon-32.png?v=4',type:'image/png',sizes:'32x32'},{url:'/favicon-192.png?v=4',type:'image/png',sizes:'192x192'},{url:'/favicon.svg?v=4',type:'image/svg+xml',sizes:'any'}],apple:[{url:'/apple-touch-icon-v4.png',type:'image/png',sizes:'180x180'}],shortcut:'/favicon.ico?v=4'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="de"><body><HiddenFindsProvider>{children}</HiddenFindsProvider></body></html>;}
