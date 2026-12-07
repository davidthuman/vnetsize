<script setup>

import { reactive, computed, watch, useId } from 'vue';

import { isValidIpV4Address } from '@/assets/js/ip';

const ipAddress = defineModel('ipAddress')
const mask = defineModel('mask')

const props = defineProps({
  labels: Boolean,
  // Smallest block allowed, as a prefix length (e.g. 29 for Azure subnets).
  maxMask: { type: Number, default: 32 },
})
const emit = defineEmits(['update:invalid'])

// Unique per instance, so several inputs on one page don't share ids.
const ipAddressId = useId();
const maskId = useId();

const inputCidr = reactive({
  ipAddress: {
    invalid: computed(() => {
      if (!inputCidr.ipAddress.clicked) {
        return false
      }
      return !isValidIpV4Address(ipAddress.value);
    }),
    clicked: false,
  },
  mask: {
    options: computed(() => Array.from({ length: props.maxMask + 1 }, (_, i) => `/${i}`).reverse()),
    invalid: computed(() => {
      if (!inputCidr.mask.clicked) {
        return false
      }
      if (mask.value) {
        return false;
      } else {
        return true;
      }
    }),
    clicked: false,
  }
})

watch(
  [() => inputCidr.ipAddress.invalid, () => inputCidr.mask.invalid],
  ([invalidIpAddress, invalidMask]) => {
    emit('update:invalid', invalidIpAddress || invalidMask)
  }
)

</script>

<template>

  <div class="flex flex-col gap-2">
    <div v-if="props.labels" class="flex text-sm text-primary">
      <div class="w-[50px]"></div>
      <label :for="ipAddressId" class="w-[160px]">IP Address</label>
      <label :for="maskId" class="w-[90px]">Mask</label>
    </div>
    <InputGroup>
      <InputGroupAddon>
        <i class="pi pi-globe"></i>
      </InputGroupAddon>
      <!-- IP Address -->
      <InputText class="max-w-[160px]" :id="ipAddressId" v-model="ipAddress" :invalid="inputCidr.ipAddress.invalid"
        placeholder="10.0.0.0" @focusout="inputCidr.ipAddress.clicked = true;" />
      <!-- Mask -->
      <Select :labelId="maskId" class="max-w-[90px]" v-model="mask" :options="inputCidr.mask.options" placeholder="/24"
        :invalid="inputCidr.mask.invalid" @focusout="inputCidr.mask.clicked = true;" />
    </InputGroup>

  </div>

</template>