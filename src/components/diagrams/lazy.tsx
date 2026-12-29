"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { MessagesGroup } from "@/i18n/client";

// 조작하는 그림(실험)을 파일별로 나누어, 그 그림이 있는 화면에서만 받게 한다. 등록부(index.tsx)는 서버에서 실행되는데, 서버 쪽에서
// 가져온 클라이언트 컴포넌트는 나뉘지 않아 실험이 없는 레슨도 26개 파일을 모두 받는다. 그래서 이 파일을 거친다.
// import()는 dynamic() 안에 경로를 그대로 적어야 나뉜다. loading은 두지 않는다: 서버가 그린 그림이 처음부터 보이고, 화면을 옮길 때는
// 그림까지 준비된 뒤에 바뀌므로 자리가 흔들리지 않는다.

/** 그림 파일의 문구도 그 그림이 있는 화면에서만 받는다. group은 파일 이름과 같다(scripts/i18n/messages.mjs). */
function localized<P extends object>(group: string, Figure: ComponentType<P>) {
  return function LocalizedFigure(props: P) {
    return (
      <MessagesGroup group={group}>
        <Figure {...props} />
      </MessagesGroup>
    );
  };
}

export const InteractiveGradientDescent = localized("InteractiveGradientDescent", dynamic(() => import("./InteractiveGradientDescent")));

export const InteractiveBiasVariance = localized("InteractiveBiasVariance", dynamic(() => import("./InteractiveBiasVariance")));

export const InteractiveConv = localized("InteractiveConv", dynamic(() => import("./InteractiveConv")));

export const InteractiveAttention = localized("InteractiveAttention", dynamic(() => import("./InteractiveAttention")));

export const InteractiveDecodingTemperature = localized("InteractiveDecodingTemperature", dynamic(() => import("./InteractiveDecodingTemperature")));

export const InteractiveThreshold = localized("InteractiveThreshold", dynamic(() => import("./InteractiveThreshold")));

export const OhmsLawExperiment = localized("OhmsLawExperiment", dynamic(() => import("./OhmsLawExperiment")));

export const CircuitExperiment = localized("ElectromagnetismExperiments", dynamic(() => import("./ElectromagnetismExperiments").then((m) => m.CircuitExperiment)));
export const CoulombExperiment = localized("ElectromagnetismExperiments", dynamic(() => import("./ElectromagnetismExperiments").then((m) => m.CoulombExperiment)));
export const InductionExperiment = localized("ElectromagnetismExperiments", dynamic(() => import("./ElectromagnetismExperiments").then((m) => m.InductionExperiment)));
export const RcExperiment = localized("ElectromagnetismExperiments", dynamic(() => import("./ElectromagnetismExperiments").then((m) => m.RcExperiment)));
export const WaveExperiment = localized("ElectromagnetismExperiments", dynamic(() => import("./ElectromagnetismExperiments").then((m) => m.WaveExperiment)));

export const AdcQuantizationExperiment = localized("EmbeddedExperiments", dynamic(() => import("./EmbeddedExperiments").then((m) => m.AdcQuantizationExperiment)));
export const BinaryLedsExperiment = localized("EmbeddedExperiments", dynamic(() => import("./EmbeddedExperiments").then((m) => m.BinaryLedsExperiment)));
export const RegisterBitsExperiment = localized("EmbeddedExperiments", dynamic(() => import("./EmbeddedExperiments").then((m) => m.RegisterBitsExperiment)));
export const RtosScheduleExperiment = localized("EmbeddedExperiments", dynamic(() => import("./EmbeddedExperiments").then((m) => m.RtosScheduleExperiment)));
export const TimerPwmExperiment = localized("EmbeddedExperiments", dynamic(() => import("./EmbeddedExperiments").then((m) => m.TimerPwmExperiment)));
export const UartFrameExperiment = localized("EmbeddedExperiments", dynamic(() => import("./EmbeddedExperiments").then((m) => m.UartFrameExperiment)));

export const CpuSchedulingExperiment = localized("OsExperiments", dynamic(() => import("./OsExperiments").then((m) => m.CpuSchedulingExperiment)));
export const DiskSchedulingExperiment = localized("OsExperiments", dynamic(() => import("./OsExperiments").then((m) => m.DiskSchedulingExperiment)));
export const PageReplacementExperiment = localized("OsExperiments", dynamic(() => import("./OsExperiments").then((m) => m.PageReplacementExperiment)));
export const PagingTranslationExperiment = localized("OsExperiments", dynamic(() => import("./OsExperiments").then((m) => m.PagingTranslationExperiment)));
export const ProcessStatesExperiment = localized("OsExperiments", dynamic(() => import("./OsExperiments").then((m) => m.ProcessStatesExperiment)));
export const RaceInterleavingExperiment = localized("OsExperiments", dynamic(() => import("./OsExperiments").then((m) => m.RaceInterleavingExperiment)));
export const SyscallBufferExperiment = localized("OsExperiments", dynamic(() => import("./OsExperiments").then((m) => m.SyscallBufferExperiment)));

export const BoxModelExperiment = localized("WebExperiments", dynamic(() => import("./WebExperiments").then((m) => m.BoxModelExperiment)));
export const CookieExperiment = localized("WebExperiments", dynamic(() => import("./WebExperiments").then((m) => m.CookieExperiment)));
export const CorsExperiment = localized("WebExperiments", dynamic(() => import("./WebExperiments").then((m) => m.CorsExperiment)));
export const EventBubblingExperiment = localized("WebExperiments", dynamic(() => import("./WebExperiments").then((m) => m.EventBubblingExperiment)));
export const EventLoopExperiment = localized("WebExperiments", dynamic(() => import("./WebExperiments").then((m) => m.EventLoopExperiment)));
export const FlexboxExperiment = localized("WebExperiments", dynamic(() => import("./WebExperiments").then((m) => m.FlexboxExperiment)));
export const ListDiffExperiment = localized("WebExperiments", dynamic(() => import("./WebExperiments").then((m) => m.ListDiffExperiment)));
export const PageLoadExperiment = localized("WebExperiments", dynamic(() => import("./WebExperiments").then((m) => m.PageLoadExperiment)));
export const ReferenceCopyExperiment = localized("WebExperiments", dynamic(() => import("./WebExperiments").then((m) => m.ReferenceCopyExperiment)));
export const RequestTimelineExperiment = localized("WebExperiments", dynamic(() => import("./WebExperiments").then((m) => m.RequestTimelineExperiment)));

export const CascadeExperiment = localized("HtmlCssExperiments", dynamic(() => import("./HtmlCssExperiments").then((m) => m.CascadeExperiment)));
export const ContrastExperiment = localized("HtmlCssExperiments", dynamic(() => import("./HtmlCssExperiments").then((m) => m.ContrastExperiment)));
export const EasingExperiment = localized("HtmlCssExperiments", dynamic(() => import("./HtmlCssExperiments").then((m) => m.EasingExperiment)));
export const FormDataExperiment = localized("HtmlCssExperiments", dynamic(() => import("./HtmlCssExperiments").then((m) => m.FormDataExperiment)));
export const GridTracksExperiment = localized("HtmlCssExperiments", dynamic(() => import("./HtmlCssExperiments").then((m) => m.GridTracksExperiment)));
export const SrcsetExperiment = localized("HtmlCssExperiments", dynamic(() => import("./HtmlCssExperiments").then((m) => m.SrcsetExperiment)));
export const StackingExperiment = localized("HtmlCssExperiments", dynamic(() => import("./HtmlCssExperiments").then((m) => m.StackingExperiment)));
export const UrlResolveExperiment = localized("HtmlCssExperiments", dynamic(() => import("./HtmlCssExperiments").then((m) => m.UrlResolveExperiment)));

export const LazyPipelineExperiment = localized("JsExperiments", dynamic(() => import("./JsExperiments").then((m) => m.LazyPipelineExperiment)));
export const RecursionExperiment = localized("JsExperiments", dynamic(() => import("./JsExperiments").then((m) => m.RecursionExperiment)));
export const RegexMatchExperiment = localized("JsExperiments", dynamic(() => import("./JsExperiments").then((m) => m.RegexMatchExperiment)));
export const SearchStepsExperiment = localized("JsExperiments", dynamic(() => import("./JsExperiments").then((m) => m.SearchStepsExperiment)));
export const TimeZonesExperiment = localized("JsExperiments", dynamic(() => import("./JsExperiments").then((m) => m.TimeZonesExperiment)));

export const ArrayGrowthExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.ArrayGrowthExperiment)));
export const BinarySearchExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.BinarySearchExperiment)));
export const BuildStagesExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.BuildStagesExperiment)));
export const CacheOrderExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.CacheOrderExperiment)));
export const CallStackExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.CallStackExperiment)));
export const HashBucketsExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.HashBucketsExperiment)));
export const IntConversionExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.IntConversionExperiment)));
export const LinkedListExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.LinkedListExperiment)));
export const PointerArithmeticExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.PointerArithmeticExperiment)));
export const PointerBoxesExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.PointerBoxesExperiment)));
export const SortingExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.SortingExperiment)));
export const StringBufferExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.StringBufferExperiment)));
export const StructPaddingExperiment = localized("CExperiments", dynamic(() => import("./CExperiments").then((m) => m.StructPaddingExperiment)));

export const AdditionOverflowExperiment = localized("LogicExperiments", dynamic(() => import("./LogicExperiments").then((m) => m.AdditionOverflowExperiment)));
export const NoiseWaveformExperiment = localized("LogicExperiments", dynamic(() => import("./LogicExperiments").then((m) => m.NoiseWaveformExperiment)));
export const NumberConverterExperiment = localized("LogicExperiments", dynamic(() => import("./LogicExperiments").then((m) => m.NumberConverterExperiment)));

export const AdderCircuitExperiment = localized("LogicCircuitExperiments", dynamic(() => import("./LogicCircuitExperiments").then((m) => m.AdderCircuitExperiment)));
export const CmosSwitchExperiment = localized("LogicCircuitExperiments", dynamic(() => import("./LogicCircuitExperiments").then((m) => m.CmosSwitchExperiment)));
export const EquivalenceExperiment = localized("LogicCircuitExperiments", dynamic(() => import("./LogicCircuitExperiments").then((m) => m.EquivalenceExperiment)));
export const ExpressionCircuitExperiment = localized("LogicCircuitExperiments", dynamic(() => import("./LogicCircuitExperiments").then((m) => m.ExpressionCircuitExperiment)));
export const GateExplorer = localized("LogicCircuitExperiments", dynamic(() => import("./LogicCircuitExperiments").then((m) => m.GateExplorer)));
export const NandConversionExperiment = localized("LogicCircuitExperiments", dynamic(() => import("./LogicCircuitExperiments").then((m) => m.NandConversionExperiment)));

export const AdderSubtractorExperiment = localized("LogicCombinationalExperiments", dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.AdderSubtractorExperiment)));
export const DecoderExperiment = localized("LogicCombinationalExperiments", dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.DecoderExperiment)));
export const HazardExperiment = localized("LogicCombinationalExperiments", dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.HazardExperiment)));
export const MuxDiagram = localized("LogicCombinationalExperiments", dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.MuxDiagram)));
export const MuxExperiment = localized("LogicCombinationalExperiments", dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.MuxExperiment)));
export const RippleAdderDiagram = localized("LogicCombinationalExperiments", dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.RippleAdderDiagram)));
export const SevenSegmentExperiment = localized("LogicCombinationalExperiments", dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.SevenSegmentExperiment)));

export const CounterExperiment = localized("LogicSequentialExperiments", dynamic(() => import("./LogicSequentialExperiments").then((m) => m.CounterExperiment)));
export const FlipFlopTypesExperiment = localized("LogicSequentialExperiments", dynamic(() => import("./LogicSequentialExperiments").then((m) => m.FlipFlopTypesExperiment)));
export const LatchFlipFlopExperiment = localized("LogicSequentialExperiments", dynamic(() => import("./LogicSequentialExperiments").then((m) => m.LatchFlipFlopExperiment)));
export const MasterSlaveDiagram = localized("LogicSequentialExperiments", dynamic(() => import("./LogicSequentialExperiments").then((m) => m.MasterSlaveDiagram)));
export const RegisterDiagram = localized("LogicSequentialExperiments", dynamic(() => import("./LogicSequentialExperiments").then((m) => m.RegisterDiagram)));
export const SetupTimingExperiment = localized("LogicSequentialExperiments", dynamic(() => import("./LogicSequentialExperiments").then((m) => m.SetupTimingExperiment)));
export const ShiftRegisterDiagram = localized("LogicSequentialExperiments", dynamic(() => import("./LogicSequentialExperiments").then((m) => m.ShiftRegisterDiagram)));
export const ShiftRegisterExperiment = localized("LogicSequentialExperiments", dynamic(() => import("./LogicSequentialExperiments").then((m) => m.ShiftRegisterExperiment)));
export const SrLatchDiagram = localized("LogicSequentialExperiments", dynamic(() => import("./LogicSequentialExperiments").then((m) => m.SrLatchDiagram)));
export const SrLatchExperiment = localized("LogicSequentialExperiments", dynamic(() => import("./LogicSequentialExperiments").then((m) => m.SrLatchExperiment)));

export const FsmDetectorExperiment = localized("LogicStateExperiments", dynamic(() => import("./LogicStateExperiments").then((m) => m.FsmDetectorExperiment)));
export const FsmEncodingExperiment = localized("LogicStateExperiments", dynamic(() => import("./LogicStateExperiments").then((m) => m.FsmEncodingExperiment)));
export const FsmStructureDiagram = localized("LogicStateExperiments", dynamic(() => import("./LogicStateExperiments").then((m) => m.FsmStructureDiagram)));
export const LutExperiment = localized("LogicStateExperiments", dynamic(() => import("./LogicStateExperiments").then((m) => m.LutExperiment)));
export const MemoryCellsDiagram = localized("LogicStateExperiments", dynamic(() => import("./LogicStateExperiments").then((m) => m.MemoryCellsDiagram)));
export const RamExperiment = localized("LogicStateExperiments", dynamic(() => import("./LogicStateExperiments").then((m) => m.RamExperiment)));
export const StateDiagram = localized("LogicStateExperiments", dynamic(() => import("./LogicStateExperiments").then((m) => m.StateDiagram)));

export const AluExperiment = localized("ArchitectureArithmeticExperiments", dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.AluExperiment)));
export const AluStructure = localized("ArchitectureArithmeticExperiments", dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.AluStructure)));
export const BoothExperiment = localized("ArchitectureArithmeticExperiments", dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.BoothExperiment)));
export const FloatAdditionExperiment = localized("ArchitectureArithmeticExperiments", dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.FloatAdditionExperiment)));
export const FloatExplorer = localized("ArchitectureArithmeticExperiments", dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.FloatExplorer)));
export const FloatFormat = localized("ArchitectureArithmeticExperiments", dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.FloatFormat)));
export const FloatSpacing = localized("ArchitectureArithmeticExperiments", dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.FloatSpacing)));
export const MultiplierExperiment = localized("ArchitectureArithmeticExperiments", dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.MultiplierExperiment)));

export const AccessTimeExperiment = localized("ArchitectureCacheExperiments", dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.AccessTimeExperiment)));
export const CacheOrganizations = localized("ArchitectureCacheExperiments", dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.CacheOrganizations)));
export const CacheStructure = localized("ArchitectureCacheExperiments", dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.CacheStructure)));
export const DirectMappedExperiment = localized("ArchitectureCacheExperiments", dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.DirectMappedExperiment)));
export const LocalityExperiment = localized("ArchitectureCacheExperiments", dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.LocalityExperiment)));
export const MemoryHierarchy = localized("ArchitectureCacheExperiments", dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.MemoryHierarchy)));
export const SetAssociativeExperiment = localized("ArchitectureCacheExperiments", dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.SetAssociativeExperiment)));
export const TlbBitsExperiment = localized("ArchitectureCacheExperiments", dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.TlbBitsExperiment)));
export const TlbCachePath = localized("ArchitectureCacheExperiments", dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.TlbCachePath)));

export const BusExperiment = localized("ArchitectureIoExperiments", dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.BusExperiment)));
export const FalseSharing = localized("ArchitectureIoExperiments", dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.FalseSharing)));
export const FlynnTaxonomy = localized("ArchitectureIoExperiments", dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.FlynnTaxonomy)));
export const IoCostExperiment = localized("ArchitectureIoExperiments", dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.IoCostExperiment)));
export const IoMemoryMap = localized("ArchitectureIoExperiments", dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.IoMemoryMap)));
export const IoTimeline = localized("ArchitectureIoExperiments", dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.IoTimeline)));
export const MesiExperiment = localized("ArchitectureIoExperiments", dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.MesiExperiment)));
export const MesiStates = localized("ArchitectureIoExperiments", dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.MesiStates)));
export const RaidExperiment = localized("ArchitectureIoExperiments", dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.RaidExperiment)));
export const SimdExperiment = localized("ArchitectureIoExperiments", dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.SimdExperiment)));

export const AmdahlExperiment = localized("ArchitectureExperiments", dynamic(() => import("./ArchitectureExperiments").then((m) => m.AmdahlExperiment)));
export const CpuTimeExperiment = localized("ArchitectureExperiments", dynamic(() => import("./ArchitectureExperiments").then((m) => m.CpuTimeExperiment)));
export const InstructionCycleExperiment = localized("ArchitectureExperiments", dynamic(() => import("./ArchitectureExperiments").then((m) => m.InstructionCycleExperiment)));
export const PowerExperiment = localized("ArchitectureExperiments", dynamic(() => import("./ArchitectureExperiments").then((m) => m.PowerExperiment)));
export const WordMeaningExperiment = localized("ArchitectureExperiments", dynamic(() => import("./ArchitectureExperiments").then((m) => m.WordMeaningExperiment)));

export const BranchFlush = localized("ArchitecturePipelineExperiments", dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.BranchFlush)));
export const BranchPredictorExperiment = localized("ArchitecturePipelineExperiments", dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.BranchPredictorExperiment)));
export const ControlSignalExperiment = localized("ArchitecturePipelineExperiments", dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.ControlSignalExperiment)));
export const DatapathExperiment = localized("ArchitecturePipelineExperiments", dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.DatapathExperiment)));
export const ForwardingPaths = localized("ArchitecturePipelineExperiments", dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.ForwardingPaths)));
export const IssueScheduleExperiment = localized("ArchitecturePipelineExperiments", dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.IssueScheduleExperiment)));
export const PipelineHazardExperiment = localized("ArchitecturePipelineExperiments", dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.PipelineHazardExperiment)));
export const PipelineOverlap = localized("ArchitecturePipelineExperiments", dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.PipelineOverlap)));
export const PipelineStagesExperiment = localized("ArchitecturePipelineExperiments", dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.PipelineStagesExperiment)));
export const SingleCycleDatapath = localized("ArchitecturePipelineExperiments", dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.SingleCycleDatapath)));

export const InstructionEncoderExperiment = localized("ArchitectureIsaExperiments", dynamic(() => import("./ArchitectureIsaExperiments").then((m) => m.InstructionEncoderExperiment)));
export const RiscvArithmeticExperiment = localized("ArchitectureIsaExperiments", dynamic(() => import("./ArchitectureIsaExperiments").then((m) => m.RiscvArithmeticExperiment)));
export const RiscvBranchExperiment = localized("ArchitectureIsaExperiments", dynamic(() => import("./ArchitectureIsaExperiments").then((m) => m.RiscvBranchExperiment)));
export const RiscvMemoryExperiment = localized("ArchitectureIsaExperiments", dynamic(() => import("./ArchitectureIsaExperiments").then((m) => m.RiscvMemoryExperiment)));
export const RiscvStackExperiment = localized("ArchitectureIsaExperiments", dynamic(() => import("./ArchitectureIsaExperiments").then((m) => m.RiscvStackExperiment)));

export const CanonicalFormExperiment = localized("LogicMapExperiments", dynamic(() => import("./LogicMapExperiments").then((m) => m.CanonicalFormExperiment)));
export const FourVariableMapExperiment = localized("LogicMapExperiments", dynamic(() => import("./LogicMapExperiments").then((m) => m.FourVariableMapExperiment)));
export const ThreeVariableMapExperiment = localized("LogicMapExperiments", dynamic(() => import("./LogicMapExperiments").then((m) => m.ThreeVariableMapExperiment)));
