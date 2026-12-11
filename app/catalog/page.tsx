import Gallery from "@/components/gallery/gallery";
import { userInfo } from "@/config/conf";

export default function Catalog(){
    return(
        <section>
            <Gallery images={userInfo.gallery}/>
        </section>
    )
}