import { getSettings } from '@/lib/content/queries';
import { Container, PageHeading } from '@/components/ui/primitives';
import { SettingsForm } from '@/components/editor/settings-form';
export default async function Settings() {
  return (
    <Container className="py-12">
      <PageHeading>Settings</PageHeading>
      <SettingsForm settings={await getSettings()} />
    </Container>
  );
}
