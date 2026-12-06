<script setup>

import { reactive, computed, watch } from 'vue';

const ipAddress = defineModel('ipAddress')
const mask = defineModel('mask')

const props = defineProps(['labels'])
const emit = defineEmits(['update:invalid'])

const inputCidr = reactive({
  ipAddress: {
    invalid: computed(() => {
      if (!inputCidr.ipAddress.clicked) {
        return false
      }
      if (ipAddress.value === null) {
        return true;
      } else if (!/^((25[0-5]|(2[0-4]|1\d|[1-9]|)\d)\.?\b){4}$/.test(ipAddress.value)) {
        return true;
      } else {
        return false;
      }
    }),
    clicked: false,
  },
  mask: {
    options: Array.from({ length: 33 }, (_, i) => `/${i}`).reverse(),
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
      <label for="ipAddress" class="w-[160px]">IP Address</label>
      <label for="mask" class="w-[90px]">Mask</label>
    </div>
    <InputGroup>
      <InputGroupAddon>
        <i class="pi pi-globe"></i>
      </InputGroupAddon>
      <!-- IP Address -->
      <InputText class="max-w-[160px]" id="idAddress" v-model="ipAddress" :invalid="inputCidr.ipAddress.invalid"
        placeholder="10.0.0.0" @focusout="inputCidr.ipAddress.clicked = true;" />
      <!-- Mask -->
      <Select id="mask" class="max-w-[90px]" v-model="mask" :options="inputCidr.mask.options" placeholder="/24"
        :invalid="inputCidr.mask.invalid" @focusout="inputCidr.mask.clicked = true;" />
    </InputGroup>

  </div>

</template>