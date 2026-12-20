import { Box, CloseButton, Portal, Spinner, Text } from '@chakra-ui/react';
import { Toaster } from '@chakra-ui/react/toast';

import { TYPE_TO_ALERT_STATUS, toaster } from '../hooks/useToast';
import { Stack } from './ui/layout';

export function ToastContainer() {
  return (
    <Portal>
      <Toaster toaster={toaster} zIndex={1400}>
        {(toast) => {
          const status = TYPE_TO_ALERT_STATUS[toast.type ?? 'info'] ?? 'info';
          const bg =
            status === 'success'
              ? 'green.600'
              : status === 'error'
                ? 'red.600'
                : status === 'warning'
                  ? 'yellow.600'
                  : 'gray.800';

          return (
            <Box
              key={toast.id}
              bg={bg}
              color="white"
              px={4}
              py={3}
              rounded="md"
              shadow="lg"
              display="flex"
              alignItems="flex-start"
              gap={3}
              pointerEvents="auto"
              maxW="sm"
            >
              {toast.type === 'loading' ? <Spinner mt={1} size="sm" /> : null}
              <Stack spacing={1} flex="1" minW={0}>
                {toast.title ? (
                  <Text fontWeight="semibold">{toast.title}</Text>
                ) : null}
                {toast.description ? (
                  <Text fontSize="sm">{toast.description}</Text>
                ) : null}
              </Stack>
              {toast.closable ? (
                <CloseButton
                  variant="ghost"
                  color="white"
                  onClick={() => toaster.dismiss(toast.id)}
                />
              ) : null}
            </Box>
          );
        }}
      </Toaster>
    </Portal>
  );
}
