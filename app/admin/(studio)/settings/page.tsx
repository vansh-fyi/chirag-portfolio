import { getSettings } from '@/lib/content/queries';
import { Container, PageHeading } from '@/components/ui/primitives';
import { SettingsForm } from '@/components/editor/settings-form';
export default async function Settings() {
  return (
    <Container className="py-12">
      <PageHeading>Site settings</PageHeading>
      <SettingsForm settings={await getSettings()} />
    </Container>
  );
}
