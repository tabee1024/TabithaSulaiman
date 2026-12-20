import WorkCollage from '../components/work/WorkCollage';
import WorkArchive from '../components/work/WorkArchive';

export default function Projects() {
    return <main className="ts-editorial-wrap ts-work-page">
        <div className="ts-work-opening"><WorkCollage heading="h1" /></div>
        <WorkArchive />
    </main>;
}
